import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ConviteColaborador from ".";

const buscarConvitePorToken = vi.hoisted(() => vi.fn());
const aceitarConvite = vi.hoisted(() => vi.fn());
vi.mock("@/services/prepCourse/conviteColaborador", () => ({
  buscarConvitePorToken,
  aceitarConvite,
}));
const refreshToken = vi.hoisted(() => vi.fn());
vi.mock("@/services/auth/refresh", () => ({ refreshToken }));
vi.mock("@/utils/decodedUser", () => ({
  decoderUser: (t: string) => ({ token: t }),
}));
// ⚠️ O formulário real de login não interessa aqui — só que ele aparece.
vi.mock("@/components/organisms/loginForm", () => ({
  default: () => <div data-login-form />,
}));
vi.mock("@/components/atoms/googleAuthButton", () => ({
  default: ({ voltar }: { voltar?: string }) => (
    <button data-google data-voltar={voltar ?? ""} />
  ),
}));
vi.mock("@/components/templates/baseTemplate", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const estado = vi.hoisted(() => ({
  token: "",
  email: "",
  doAuth: vi.fn(),
}));
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({
    data: {
      token: estado.token,
      // a conta tem os dados: o formulário não pode puxá-los
      user: {
        email: estado.email,
        firstName: "Conta",
        lastName: "Antiga",
        useSocialName: true,
        socialName: "Social",
        phone: "(21) 97777-0000",
      },
    },
    doAuth: estado.doAuth,
  }),
}));

const convite = (over = {}) => ({
  nomeCursinho: "Cursinho Popular",
  funcao: "Professor",
  email: "ana@x.com",
  situacao: "pendente",
  expiraEm: "2026-10-01",
  temConta: true,
  ...over,
});

const pagina = (search = "?token=abc") => (
  <MemoryRouter initialEntries={[`/convite-colaborador${search}`]}>
    <ConviteColaborador />
  </MemoryRouter>
);
const montar = (search?: string) => render(pagina(search));

const digitar = (campo: RegExp, valor: string) =>
  fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } });

const preencher = async () => {
  await screen.findByText("Seus dados como colaborador");
  digitar(/^Nome\*?$/, " Ana ");
  digitar(/^Sobrenome/, "Souza");
  digitar(/^Telefone/, "+55 11 98888-0000");
};
const enviar = () => fireEvent.click(screen.getByText("Aceitar convite"));

const dados = {
  firstName: "Ana",
  lastName: "Souza",
  useSocialName: false,
  phone: "11988880000",
};

describe("ConviteColaborador (convite 04)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado.token = "login";
    estado.email = "Ana@X.com";
    buscarConvitePorToken.mockResolvedValue(convite());
    aceitarConvite.mockResolvedValue(undefined);
    refreshToken.mockResolvedValue({ access_token: "novo" });
  });

  it("⚠️ mostra cursinho e função ANTES de aceitar — não aceita ao abrir", async () => {
    // A página antiga aceitava no carregamento, sem a pessoa decidir.
    montar();

    expect(await screen.findByText(/Convite para o Cursinho Popular/)).toBeTruthy();
    expect(screen.getByText("Professor")).toBeTruthy();
    expect(aceitarConvite).not.toHaveBeenCalled();
  });

  it("⚠️ aceitar renova a sessão — o menu de colaborador aparece sem relogar", async () => {
    const { container } = montar();

    await preencher();
    enviar();

    await screen.findByText("Convite aceito!");
    expect(aceitarConvite).toHaveBeenCalledWith("abc", "login", dados);
    // ⚠️ nova: uma que começou antes do aceite não traria as permissões (094)
    expect(refreshToken).toHaveBeenCalledWith({ nova: true });
    expect(estado.doAuth).toHaveBeenCalledWith({ token: "novo" });
    expect(container.querySelector("[data-erro]")).toBeNull();
  });

  it("⚠️ logado com OUTRA conta: avisa e não oferece aceitar", async () => {
    estado.email = "outra@y.com";
    const { container } = montar();

    await waitFor(() =>
      expect(container.querySelector("[data-conta-errada]")).toBeTruthy(),
    );
    expect(container.querySelector("[data-aceitar]")).toBeNull();
  });

  it("sem login e com conta: o formulário de login aparece na página", async () => {
    estado.token = "";
    const { container } = montar();

    await waitFor(() =>
      expect(container.querySelector("[data-login-form]")).toBeTruthy(),
    );
  });

  it("⚠️ sem login e com conta: o Google volta para este convite (login-com-google 04)", async () => {
    estado.token = "";
    const { container } = montar();

    await waitFor(() =>
      expect(
        container.querySelector("[data-google]")?.getAttribute("data-voltar"),
      ).toBe("/convite-colaborador?token=abc"),
    );
  });

  it("⚠️ sem conta: leva ao cadastro pelo convite (card 05)", async () => {
    estado.token = "";
    buscarConvitePorToken.mockResolvedValue(convite({ temConta: false }));
    const { container } = montar();

    await waitFor(() =>
      expect(container.querySelector("[data-criar-conta]")).toBeTruthy(),
    );
    expect(container.querySelector("[data-login-form]")).toBeNull();
  });

  it("convite expirado: a mensagem, sem botão", async () => {
    buscarConvitePorToken.mockResolvedValue(convite({ situacao: "expirado" }));
    const { container } = montar();

    expect(await screen.findByText(/Este convite expirou/)).toBeTruthy();
    expect(container.querySelector("[data-aceitar]")).toBeNull();
  });

  it("recusa do servidor aparece na tela, sem apagar o que foi digitado", async () => {
    aceitarConvite.mockRejectedValue(new Error("Você já é colaborador deste cursinho."));
    montar();

    await preencher();
    enviar();

    expect(
      await screen.findByText("Você já é colaborador deste cursinho."),
    ).toBeTruthy();
    expect(screen.getByLabelText(/^Sobrenome/)).toHaveProperty("value", "Souza");
    expect(screen.getByLabelText(/^Telefone/)).toHaveProperty(
      "value",
      "(11) 98888-0000",
    );
  });

  describe("dados do colaborador (074/03)", () => {
    it("⚠️ começa vazio, e vazio não envia: o erro fica em cada campo", async () => {
      montar();
      await screen.findByText("Seus dados como colaborador");
      expect(screen.getByLabelText(/^Nome\*?$/)).toHaveProperty("value", "");
      expect(screen.getByLabelText(/^Sobrenome/)).toHaveProperty("value", "");
      expect(screen.getByLabelText(/^Telefone/)).toHaveProperty("value", "");
      expect(
        screen.getByLabelText("Usar nome social").getAttribute("aria-checked"),
      ).toBe("false");

      enviar();

      expect(await screen.findByText("Informe seu nome.")).toBeTruthy();
      expect(screen.getByText("Informe seu sobrenome.")).toBeTruthy();
      expect(screen.getByText(/Informe (seu|o) telefone/)).toBeTruthy();
      expect(aceitarConvite).not.toHaveBeenCalled();
    });

    it("marcar nome social exige o nome social; desmarcar não o envia", async () => {
      montar();
      await preencher();
      const usar = screen.getByLabelText("Usar nome social");
      fireEvent.click(usar);
      enviar();
      expect(await screen.findByText("Informe seu nome social.")).toBeTruthy();
      expect(aceitarConvite).not.toHaveBeenCalled();

      digitar(/^Nome social/, "Nina");
      aceitarConvite.mockRejectedValueOnce(new Error("Tente de novo."));
      enviar();
      await screen.findByText("Tente de novo.");
      expect(aceitarConvite).toHaveBeenLastCalledWith("abc", "login", {
        ...dados,
        useSocialName: true,
        socialName: "Nina",
      });

      fireEvent.click(usar);
      enviar();
      await screen.findByText("Convite aceito!");
      expect(aceitarConvite).toHaveBeenLastCalledWith("abc", "login", dados);
    });

    it("⚠️ entrar pelo login da página cai no formulário, sem aceitar sozinho", async () => {
      estado.token = "";
      const { container, rerender } = montar();
      await waitFor(() =>
        expect(container.querySelector("[data-login-form]")).toBeTruthy(),
      );

      estado.token = "login"; // o store recebe o login com a página montada
      rerender(pagina());

      expect(await screen.findByText("Seus dados como colaborador")).toBeTruthy();
      expect(container.querySelector("[data-login-form]")).toBeNull();
      expect(aceitarConvite).not.toHaveBeenCalled();
    });

    it("telefone sem DDD não envia", async () => {
      montar();
      await preencher();
      digitar(/^Telefone/, "98888-0000");
      enviar();
      expect(await screen.findByText(/telefone com DDD/)).toBeTruthy();
      expect(aceitarConvite).not.toHaveBeenCalled();
    });
  });

  describe("convite de representante (tickets/075 03)", () => {
    const representante = (over = {}) =>
      convite({ type: "representative", ...over });

    it("diz que é para representar, antes e depois de aceitar", async () => {
      buscarConvitePorToken.mockResolvedValue(representante());
      montar();
      expect(
        await screen.findByText(/convidado para representar o cursinho/),
      ).toBeTruthy();
      expect(screen.getByText("Seus dados como representante")).toBeTruthy();
      digitar(/^Nome\*?$/, "Ana");
      digitar(/^Sobrenome/, "Souza");
      digitar(/^Telefone/, "11988880000");
      enviar();
      expect(
        await screen.findByText(/Você agora representa o Cursinho Popular/),
      ).toBeTruthy();
      expect(aceitarConvite).toHaveBeenCalledWith("abc", "login", dados);
    });

    it("vencido: pede o novo à equipe, não à coordenação", async () => {
      buscarConvitePorToken.mockResolvedValue(
        representante({ situacao: "expirado" }),
      );
      montar();
      expect(await screen.findByText(/equipe do Você na Facul/)).toBeTruthy();
      expect(screen.queryByText(/coordenação/)).toBeNull();
    });
  });

  it("link sem token ou inexistente: mensagem", async () => {
    montar("");

    expect(await screen.findByText("Link de convite inválido.")).toBeTruthy();
    expect(buscarConvitePorToken).not.toHaveBeenCalled();
  });
});
