import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { toast } from "react-toastify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/toast";
import CadastroGoogle from "@/pages/cadastroGoogle";
import Register from ".";

/*
  tickets/092: o formulário e a página avisavam, cada um o seu. Aqui o
  formulário e o toast são os reais — o defeito só aparece com os dois juntos.
*/
const api = vi.hoisted(() => ({
  registerUser: vi.fn(),
  buscarConvitePorToken: vi.fn(),
  cadastrarPeloConvite: vi.fn(),
  buscarCadastroGoogle: vi.fn(),
  concluirCadastroGoogle: vi.fn(),
  concluirCadastroGooglePeloConvite: vi.fn(),
}));
vi.mock("@/services/auth/registerUser", () => ({ registerUser: api.registerUser }));
vi.mock("@/services/auth/validNewEmail", () => ({
  validNewEmail: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/services/prepCourse/conviteColaborador", () => ({
  buscarConvitePorToken: api.buscarConvitePorToken,
  cadastrarPeloConvite: api.cadastrarPeloConvite,
}));
vi.mock("@/services/auth/google", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/auth/google")>()),
  buscarCadastroGoogle: api.buscarCadastroGoogle,
  concluirCadastroGoogle: api.concluirCadastroGoogle,
  concluirCadastroGooglePeloConvite: api.concluirCadastroGooglePeloConvite,
}));
vi.mock("@/utils/decodedUser", () => ({ decoderUser: (t: string) => ({ token: t }) }));
vi.mock("@/store/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/store/auth")>()),
  useAuthStore: () => ({ doAuth: vi.fn() }),
}));
vi.mock("@/components/templates/baseTemplate", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const convite = {
  nomeCursinho: "Cursinho Popular",
  funcao: "Professor",
  email: "ana@x.com",
  situacao: "pendente",
  expiraEm: "2099-10-01",
  temConta: false,
};
const FRASE = "Você agora faz parte do Cursinho Popular como Professor.";

const montar = (url: string) =>
  render(
    <>
      <Toaster />
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/cadastro" element={<Register />} />
          <Route path="/cadastro/google" element={<CadastroGoogle />} />
          <Route path="*" element={<div data-painel />} />
        </Routes>
      </MemoryRouter>
    </>,
  );

const digitar = (rotulo: RegExp, value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name: rotulo }), { target: { value } });

const passo1 = async ({ comEmail = true } = {}) => {
  const continuar = await screen.findByRole("button", { name: "Continuar" });
  if (comEmail) digitar(/Email/, "ana@x.com");
  for (const id of ["password", "password_confirmation"])
    fireEvent.change(document.getElementById(id)!, { target: { value: "Senha@123" } });
  fireEvent.click(continuar);
};

const passo2 = async ({ colaborador = false } = {}) => {
  await screen.findByRole("textbox", { name: /Apelido/ });
  digitar(/Apelido/, "Aninha");
  if (colaborador) {
    digitar(/^Nome(?! social)/, "Ana");
    digitar(/Sobrenome/, "Souza");
    digitar(/Telefone|WhatsApp/i, "16999990000");
  }
  fireEvent.click(screen.getByRole("checkbox", { name: /14 anos/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /termos de uso/ }));
  fireEvent.click(screen.getByText("Cadastrar"));
};

const avisos = () => screen.queryAllByRole("alert").map((a) => a.textContent);
const soUmAviso = async (texto: string) => {
  await waitFor(() => expect(avisos()).toContain(texto));
  // Dá tempo de um segundo aviso aparecer, se houver.
  await new Promise((r) => setTimeout(r, 100));
  expect(avisos()).toEqual([texto]);
};

describe("um aviso só ao concluir o cadastro (tickets/092)", () => {
  beforeEach(() => {
    toast.dismiss();
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    api.registerUser.mockResolvedValue(undefined);
    api.buscarConvitePorToken.mockResolvedValue(convite);
    api.cadastrarPeloConvite.mockResolvedValue({ access_token: "t" });
    api.concluirCadastroGoogle.mockResolvedValue({ access_token: "t" });
    api.buscarCadastroGoogle.mockResolvedValue({
      email: "ana@x.com",
      firstName: "Ana",
      lastName: "Souza",
    });
  });

  it("⚠️ cadastro comum: diz que falta confirmar o email, como o título", async () => {
    montar("/cadastro");
    await passo1();
    await passo2();
    await soUmAviso("Conta criada! Falta confirmar o seu email.");
    expect(screen.getByText("Seu cadastro ainda não foi concluído")).toBeInTheDocument();
    expect(api.registerUser).toHaveBeenCalledTimes(1);
  });

  it("⚠️ cadastro recusado: um erro só, e continua no formulário", async () => {
    api.registerUser.mockRejectedValue(new Error("Não deu certo"));
    montar("/cadastro");
    await passo1();
    await passo2();
    await soUmAviso("Não deu certo");
    expect(screen.getByRole("textbox", { name: /Apelido/ })).toHaveValue("Aninha");
  });

  it("⚠️ o erro não some sozinho, dá para fechar, e sai ao tentar de novo", async () => {
    api.registerUser.mockRejectedValueOnce(new Error("Não deu certo"));
    montar("/cadastro");
    await passo1();
    await passo2();
    await soUmAviso("Não deu certo");
    const aviso = screen.getByRole("alert").closest(".Toastify__toast")!;
    expect(aviso.querySelector(".Toastify__close-button")).toBeTruthy();
    // Sem prazo, a barra de tempo não anda.
    expect(aviso.querySelector(".Toastify__progress-bar--animated")).toBeNull();

    fireEvent.click(screen.getByText("Cadastrar"));
    await waitFor(() => expect(api.registerUser).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(avisos()).toEqual(["Conta criada! Falta confirmar o seu email."]),
    );
  });

  it("pelo convite: a conta já entra, sem falar em confirmar o email", async () => {
    const { container } = montar("/cadastro?convite=abc");
    await passo1({ comEmail: false });
    await passo2({ colaborador: true });
    await soUmAviso(`Conta criada! ${FRASE}`);
    expect(container.querySelector("[data-painel]")).toBeTruthy();
  });

  it("pelo Google: a conta já entra, com o aviso de sempre", async () => {
    const { container } = montar("/cadastro/google");
    await passo2();
    await soUmAviso("Cadastro realizado com sucesso");
    expect(container.querySelector("[data-painel]")).toBeTruthy();
  });

  it("pelo Google com convite: só a frase de entrada no cursinho", async () => {
    api.buscarCadastroGoogle.mockResolvedValue({
      email: "ana@x.com",
      firstName: "Ana",
      lastName: "Souza",
      convite: "tok",
    });
    api.concluirCadastroGooglePeloConvite.mockResolvedValue({ access_token: "t" });
    const { container } = montar("/cadastro/google");
    await passo2({ colaborador: true });
    await soUmAviso(FRASE);
    expect(container.querySelector("[data-painel]")).toBeTruthy();
  });
});
