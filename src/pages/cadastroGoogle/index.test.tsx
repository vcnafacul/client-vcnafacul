import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CadastroGoogle from ".";

const buscarCadastroGoogle = vi.hoisted(() => vi.fn());
const concluirCadastroGoogle = vi.hoisted(() => vi.fn());
const concluirCadastroGooglePeloConvite = vi.hoisted(() => vi.fn());
vi.mock("@/services/auth/google", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/auth/google")>()),
  buscarCadastroGoogle,
  concluirCadastroGoogle,
  concluirCadastroGooglePeloConvite,
}));
const buscarConvitePorToken = vi.hoisted(() => vi.fn());
vi.mock("@/services/prepCourse/conviteColaborador", () => ({
  buscarConvitePorToken,
}));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn() } }));
vi.mock("@/components/atoms/googleAuthButton", () => ({
  default: ({ label, convite }: { label: string; convite?: string }) => (
    <button data-google data-convite={convite ?? ""}>
      {label}
    </button>
  ),
}));
vi.mock("@/utils/decodedUser", () => ({
  decoderUser: (t: string) => ({ token: t }),
}));
const doAuth = vi.hoisted(() => vi.fn());
vi.mock("@/store/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/store/auth")>()),
  useAuthStore: () => ({ doAuth }),
}));
vi.mock("@/components/templates/baseTemplate", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

/*
  ⚠️ O formulário real (o passo 2 do cadastro) já tem os seus testes de
  validação. O dublê mostra o que a página passa e dispara o `onRegister`
  como o formulário faria.
*/
const step2 = vi.hoisted(() => vi.fn());
vi.mock("@/components/organisms/registerForm/setps/step2", () => ({
  default: (props: {
    back?: () => void;
    onRegister: (d: unknown) => Promise<void>;
  }) => {
    step2(props);
    return (
      <button
        onClick={() =>
          props
            .onRegister({
              email: "ignorado@x.com",
              password: "nao-vai",
              firstName: "Ana Maria",
              lastName: "Souza",
              socialName: "Nina",
              phone: "11988880000",
              nickname: "Aninha",
              isAtLeast14: true,
              lgpd: true,
            })
            .catch(() => undefined)
        }
      >
        cadastrar
      </button>
    );
  },
}));

function Onde() {
  return <div data-testid="onde">{useLocation().pathname}</div>;
}

const montar = () =>
  render(
    <MemoryRouter initialEntries={["/cadastro/google"]}>
      <Routes>
        <Route path="/cadastro/google" element={<CadastroGoogle />} />
        <Route path="*" element={<Onde />} />
      </Routes>
    </MemoryRouter>,
  );

describe("CadastroGoogle (login-com-google 03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    buscarCadastroGoogle.mockResolvedValue({
      email: "ana@gmail.com",
      firstName: "Ana",
      lastName: "Silva",
    });
    concluirCadastroGoogle.mockResolvedValue({
      access_token: "sessao",
      voltar: "/inscricao",
    });
  });

  it("mostra o email do Google, sem passo anterior nem dados do colaborador", async () => {
    montar();

    expect(await screen.findByText("ana@gmail.com")).toBeTruthy();
    expect(step2.mock.calls[0][0].back).toBeUndefined();
    expect(step2.mock.calls[0][0].pedeDadosDoColaborador).toBe(false);
  });

  it("⚠️ conclui sem mandar email nem senha, entra e vai para o voltar", async () => {
    montar();
    fireEvent.click(await screen.findByText("cadastrar"));

    await waitFor(() =>
      expect(screen.getByTestId("onde").textContent).toBe("/inscricao"),
    );
    const enviado = concluirCadastroGoogle.mock.calls[0][0];
    // só a conta: nada de nome, telefone, email ou senha (073/06)
    expect(enviado).toEqual({ nickname: "Aninha", isAtLeast14: true, lgpd: true });
    expect(doAuth).toHaveBeenCalledWith({ token: "sessao" });
  });

  it("⚠️ cadastro vencido (401): mostra o aviso e o botão para recomeçar", async () => {
    const { ErroDoCadastroGoogle } = await import("@/services/auth/google");
    buscarCadastroGoogle.mockRejectedValue(new ErroDoCadastroGoogle("x", 401));
    montar();

    expect(await screen.findByText(/tempo para concluir o cadastro acabou/)).toBeTruthy();
    expect(screen.getByText("Entrar com Google de novo")).toBeTruthy();
    expect(screen.queryByText("cadastrar")).toBeNull();
  });

  it("venceu no envio: troca o formulário pelo aviso", async () => {
    const { ErroDoCadastroGoogle } = await import("@/services/auth/google");
    concluirCadastroGoogle.mockRejectedValue(new ErroDoCadastroGoogle("x", 401));
    montar();
    fireEvent.click(await screen.findByText("cadastrar"));

    expect(await screen.findByText(/tempo para concluir o cadastro acabou/)).toBeTruthy();
    expect(doAuth).not.toHaveBeenCalled();
  });
});

describe("CadastroGoogle — com convite (login-com-google 05)", () => {
  const convite = (over = {}) => ({
    nomeCursinho: "Cursinho Popular",
    funcao: "Professor",
    email: "Ana@Gmail.com",
    situacao: "pendente",
    expiraEm: "2026-10-01",
    temConta: false,
    ...over,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    buscarCadastroGoogle.mockResolvedValue({
      email: "ana@gmail.com",
      firstName: "Ana",
      lastName: "Silva",
      convite: "tok",
    });
    buscarConvitePorToken.mockResolvedValue(convite());
    concluirCadastroGooglePeloConvite.mockResolvedValue({ access_token: "colab" });
    concluirCadastroGoogle.mockResolvedValue({ access_token: "aluno", voltar: "/x" });
  });

  it("⚠️ email confere: mostra o convite e cria a conta pelo convite", async () => {
    montar();
    expect(await screen.findByText(/Ao concluir, você já entra como colaborador/)).toBeTruthy();

    fireEvent.click(screen.getByText("cadastrar"));

    await waitFor(() =>
      expect(screen.getByTestId("onde").textContent).toBe("/dashboard"),
    );
    // o nome que o Google deu sugere o do colaborador
    expect(step2.mock.lastCall![0]).toMatchObject({
      pedeDadosDoColaborador: true,
      valoresIniciais: { firstName: "Ana", lastName: "Silva" },
    });
    expect(screen.queryByText("cadastrar")).toBeNull();
    expect(concluirCadastroGooglePeloConvite).toHaveBeenCalledWith({
      nickname: "Aninha",
      isAtLeast14: true,
      lgpd: true,
      firstName: "Ana Maria",
      lastName: "Souza",
      socialName: "Nina",
      phone: "11988880000",
    });
    expect(concluirCadastroGoogle).not.toHaveBeenCalled();
    expect(doAuth).toHaveBeenCalledWith({ token: "colab" });
  });

  it("convite de representante: o texto fala em representar (075/03)", async () => {
    buscarConvitePorToken.mockResolvedValue(convite({ type: "representative" }));
    montar();
    expect(
      await screen.findByText(/Ao concluir, você já entra como representante/),
    ).toBeTruthy();
  });

  it("⚠️ email diferente: não mostra o formulário; oferece outra conta ou seguir sem convite", async () => {
    buscarConvitePorToken.mockResolvedValue(convite({ email: "bia@x.com" }));
    montar();

    expect(await screen.findByText(/bia@x.com/)).toBeTruthy();
    expect(screen.queryByText("cadastrar")).toBeNull();
    expect(
      screen.getByText("Entrar com outra conta Google").getAttribute("data-convite"),
    ).toBe("tok");

    fireEvent.click(screen.getByText("Criar conta sem o convite"));
    fireEvent.click(await screen.findByText("cadastrar"));

    await waitFor(() => expect(concluirCadastroGoogle).toHaveBeenCalled());
    expect(concluirCadastroGooglePeloConvite).not.toHaveBeenCalled();
  });

  it("convite que não vale mais: avisa e segue o cadastro comum", async () => {
    buscarConvitePorToken.mockResolvedValue(convite({ situacao: "cancelado" }));
    montar();

    expect(
      await screen.findByText(/Este convite não vale mais.*convite ao cursinho/),
    ).toBeTruthy();
    fireEvent.click(screen.getByText("cadastrar"));
    await waitFor(() => expect(concluirCadastroGoogle).toHaveBeenCalled());
  });

  it("⚠️ convite venceu no envio (400): avisa, e o próximo envio vai sem o convite", async () => {
    const { ErroDoCadastroGoogle } = await import("@/services/auth/google");
    concluirCadastroGooglePeloConvite.mockRejectedValue(
      new ErroDoCadastroGoogle("Este convite expirou.", 400),
    );
    montar();
    await screen.findByText("cadastrar");
    buscarConvitePorToken.mockResolvedValue(convite({ situacao: "expirado" }));
    fireEvent.click(screen.getByText("cadastrar"));

    expect(await screen.findByText(/Este convite expirou. Você pode concluir/)).toBeTruthy();
    expect(doAuth).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("cadastrar"));
    await waitFor(() => expect(concluirCadastroGoogle).toHaveBeenCalledTimes(1));
    // sem o convite, o nome e o telefone não vão
    expect(concluirCadastroGoogle.mock.calls[0][0]).toEqual({
      nickname: "Aninha",
      isAtLeast14: true,
      lgpd: true,
    });
    expect(concluirCadastroGooglePeloConvite).toHaveBeenCalledTimes(1);
  });

  it("convite reenviado no meio (404): segue sem o convite", async () => {
    const { ErroDoCadastroGoogle } = await import("@/services/auth/google");
    concluirCadastroGooglePeloConvite.mockRejectedValue(
      new ErroDoCadastroGoogle("Convite não encontrado.", 404),
    );
    montar();
    await screen.findByText("cadastrar");
    buscarConvitePorToken.mockRejectedValue(
      Object.assign(new Error("x"), { status: 404 }),
    );
    fireEvent.click(screen.getByText("cadastrar"));

    expect(await screen.findByText(/Convite não encontrado. Você pode concluir/)).toBeTruthy();
  });

  it.each([
    ["o convite ainda vale", () => Promise.resolve(convite())],
    ["a consulta falhou", () => Promise.reject(new TypeError("rede"))],
  ])("⚠️ dado recusado (400) e %s: o convite continua (079)", async (_, consulta) => {
    const { ErroDoCadastroGoogle } = await import("@/services/auth/google");
    concluirCadastroGooglePeloConvite.mockRejectedValue(
      new ErroDoCadastroGoogle("Informe o telefone com DDD", 400),
    );
    montar();
    await screen.findByText("cadastrar");
    buscarConvitePorToken.mockImplementation(consulta);
    fireEvent.click(screen.getByText("cadastrar"));
    await waitFor(() => expect(buscarConvitePorToken).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByText("cadastrar"));
    await waitFor(() =>
      expect(concluirCadastroGooglePeloConvite).toHaveBeenCalledTimes(2),
    );
    expect(concluirCadastroGoogle).not.toHaveBeenCalled();
    expect(screen.queryByText(/sem o convite/)).toBeNull();
  });
});
