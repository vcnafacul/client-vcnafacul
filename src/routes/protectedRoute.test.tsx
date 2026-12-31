import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProtectedRoute from "./protectedRoute";

/**
 * tickets/070-06: tela com login aberta sem login vai para o login e, depois
 * de entrar, volta para o endereço. Antes ia para a home e o endereço se perdia.
 */
const sessao = vi.hoisted(() => ({ token: "", logout: vi.fn(), doAuth: vi.fn() }));
vi.mock("../store/auth", () => ({
  useAuthStore: () => ({
    data: { token: sessao.token },
    logout: sessao.logout,
    doAuth: sessao.doAuth,
  }),
}));
const encerrarSessaoQueNaoRenovou = vi.hoisted(() => vi.fn());
vi.mock("../services/auth/logout", () => ({ encerrarSessaoQueNaoRenovou }));
const refreshToken = vi.hoisted(() => vi.fn());
vi.mock("../services/auth/refresh", () => ({ refreshToken }));

const token = (exp: number) => `x.${btoa(JSON.stringify({ exp }))}.y`;
const VALIDO = token(4102444800); // 2100
const VENCIDO = token(1000000000); // 2001

function Onde() {
  const { pathname, search } = useLocation();
  return <div data-testid="onde">{pathname + search}</div>;
}

const montar = (entrada = "/dashboard/turmas?periodo=3") =>
  render(
    <MemoryRouter initialEntries={[entrada]}>
      <Routes>
        <Route
          path="/dashboard/*"
          element={
            <ProtectedRoute>
              <div>tela com login</div>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Onde />} />
      </Routes>
    </MemoryRouter>,
  );

describe("ProtectedRoute — login com volta (070-06)", () => {
  beforeEach(() => {
    sessao.token = "";
    sessao.logout.mockReset();
    refreshToken.mockReset();
    encerrarSessaoQueNaoRenovou.mockReset().mockResolvedValue(undefined);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("logado, mostra a tela", () => {
    sessao.token = VALIDO;
    montar();
    expect(screen.getByText("tela com login")).toBeInTheDocument();
  });

  it("sem login, vai para o login com o endereço (e a query) para voltar", async () => {
    montar();
    await waitFor(() =>
      expect(screen.getByTestId("onde").textContent).toBe(
        "/login?voltar=%2Fdashboard%2Fturmas%3Fperiodo%3D3&aviso=entrar",
      ),
    );
  });

  it("sessão vencida que não renova: desloga e vai para o login com o aviso de sessão", async () => {
    sessao.token = VENCIDO;
    refreshToken.mockRejectedValue(new Error("refresh falhou"));
    montar("/dashboard/turmas");
    await waitFor(() =>
      expect(screen.getByTestId("onde").textContent).toBe(
        "/login?voltar=%2Fdashboard%2Fturmas&aviso=sessao",
      ),
    );
    expect(sessao.logout).toHaveBeenCalledTimes(1);
    expect(encerrarSessaoQueNaoRenovou).toHaveBeenCalledTimes(1);
  });

  it("⚠️ renovou: grava as permissões do token novo, não as de antes (094)", async () => {
    sessao.token = VENCIDO;
    const novo = `x.${btoa(JSON.stringify({ exp: 4102444800, user: { id: "u1" }, roles: ["gerenciarTurmas"] }))}.y`;
    refreshToken.mockResolvedValue({ access_token: novo });
    montar();
    await waitFor(() =>
      expect(sessao.doAuth).toHaveBeenCalledWith(
        expect.objectContaining({ token: novo, permissao: { gerenciarTurmas: true } }),
      ),
    );
  });

  it("token ilegível: desloga e vai para o login com o aviso de sessão", async () => {
    sessao.token = "lixo";
    montar("/dashboard");
    await waitFor(() =>
      expect(screen.getByTestId("onde").textContent).toBe("/login?voltar=%2Fdashboard&aviso=sessao"),
    );
  });

  it("o token some com a tela aberta (o fetchWrapper deslogou): aviso de sessão, não de entrar", async () => {
    sessao.token = VALIDO;
    const { rerender } = montar("/dashboard/turmas");
    expect(screen.getByText("tela com login")).toBeInTheDocument();
    sessao.token = "";
    rerender(
      <MemoryRouter initialEntries={["/dashboard/turmas"]}>
        <Routes>
          <Route
            path="/dashboard/*"
            element={
              <ProtectedRoute>
                <div>tela com login</div>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Onde />} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("onde").textContent).toBe(
        "/login?voltar=%2Fdashboard%2Fturmas&aviso=sessao",
      ),
    );
  });
});
