import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Login from ".";

/*
  tickets/065-01: quem chega ao /login a partir da inscrição volta para ela
  depois de entrar, em vez de cair no dashboard.
*/
const sessao = vi.hoisted(() => ({ token: "" }));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: sessao.token } }),
}));
vi.mock("../../components/organisms/loginForm", () => ({
  default: ({ onLogin }: { onLogin?: () => void }) => (
    <button data-tem-on-login={String(!!onLogin)} onClick={() => onLogin?.()}>
      entrar
    </button>
  ),
}));
vi.mock("@/components/molecules/entrarComGoogle", () => ({
  default: ({ voltar }: { voltar?: string }) => <div data-google-voltar={voltar ?? ""} />,
}));
vi.mock("../../components/templates/baseTemplate", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function Onde() {
  const { pathname, search } = useLocation();
  return <div data-testid="onde">{pathname + search}</div>;
}

const montar = (search = "") =>
  render(
    <MemoryRouter initialEntries={[`/login${search}`]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Onde />} />
      </Routes>
    </MemoryRouter>,
  );

const INSCRICAO = "/cursinho/inscricao/abc";
const COM_VOLTAR = `?voltar=${encodeURIComponent(INSCRICAO)}`;

describe("Login — ?voltar= (065-01)", () => {
  beforeEach(() => {
    sessao.token = "";
  });

  it("depois de entrar, volta para a inscrição", () => {
    montar(COM_VOLTAR);
    fireEvent.click(screen.getByText("entrar"));
    expect(screen.getByTestId("onde").textContent).toBe(INSCRICAO);
  });

  it("quem já está logado vai direto para a inscrição", () => {
    sessao.token = "t";
    montar(COM_VOLTAR);
    expect(screen.getByTestId("onde").textContent).toBe(INSCRICAO);
  });

  it("o Google e os links levam o voltar adiante", () => {
    const { container } = montar(COM_VOLTAR);
    expect(
      container.querySelector("[data-google-voltar]")!.getAttribute("data-google-voltar"),
    ).toBe(INSCRICAO);
    expect(screen.getByText("Esqueci minha senha").getAttribute("href")).toBe(
      `/esqueci-minha-senha${COM_VOLTAR}`,
    );
  });

  it("\"Não possuo cadastro\" volta para a inscrição, que tem o cadastro dela", () => {
    montar(COM_VOLTAR);
    expect(screen.getByText("Não possuo cadastro").getAttribute("href")).toBe(INSCRICAO);
  });

  it("sem voltar: o formulário decide (dashboard), como antes", () => {
    const { container } = montar();
    expect(screen.getByText("entrar").getAttribute("data-tem-on-login")).toBe("false");
    expect(
      container.querySelector("[data-google-voltar]")!.getAttribute("data-google-voltar"),
    ).toBe("");
    expect(screen.getByText("Esqueci minha senha").getAttribute("href")).toBe(
      "/esqueci-minha-senha",
    );
    expect(screen.getByText("Não possuo cadastro").getAttribute("href")).toBe("/cadastro");
  });

  it("logado e sem voltar: dashboard", () => {
    sessao.token = "t";
    montar();
    expect(screen.getByTestId("onde").textContent).toBe("/dashboard");
  });

  it("⚠️ voltar para outro domínio é ignorado", () => {
    sessao.token = "t";
    montar("?voltar=%2F%2Fsite-malicioso.com");
    expect(screen.getByTestId("onde").textContent).toBe("/dashboard");
  });
});
