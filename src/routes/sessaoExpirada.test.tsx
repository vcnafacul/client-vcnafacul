import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { toast } from "react-toastify";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/toast";
import Login from "@/pages/login";
import Materia from "@/pages/materia";
import { useAuthStore } from "@/store/auth";
import ProtectedRoute from "./protectedRoute";

/*
  tickets/093: a tela, a rota protegida, o fetchWrapper, o login e os avisos
  reais — os avisos a mais só aparecem com todos juntos.
*/
vi.mock("@/components/templates/baseTemplate", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const token = (segundos: number) =>
  `x.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + segundos }))}.y`;
const avisos = () => screen.queryAllByRole("alert").map((a) => a.textContent);
const ID = "a".repeat(24);

const location = { href: "", pathname: "", search: "" };
const chamadas = vi.fn();

const montar = () => {
  const router = createMemoryRouter(
    [
      { path: "/dashboard", element: <ProtectedRoute>painel</ProtectedRoute> },
      {
        path: "/dashboard/estudo/:nomeMateria",
        element: (
          <ProtectedRoute>
            <Materia />
          </ProtectedRoute>
        ),
      },
      { path: "/login", element: <Login /> },
    ],
    { initialEntries: ["/dashboard"] },
  );
  // O fetchWrapper lê o endereço do navegador
  const copiar = () => Object.assign(location, router.state.location);
  copiar();
  router.subscribe(copiar);
  render(
    <>
      <Toaster />
      <RouterProvider router={router} />
    </>,
  );
  return router;
};

beforeEach(() => {
  chamadas.mockReset();
  vi.stubGlobal("location", location);
  vi.stubGlobal("fetch", (url: string) => {
    chamadas(url);
    return Promise.resolve(new Response("{}", { status: 401 }));
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("⚠️ login expirado ao abrir uma matéria: só o aviso de sessão expirada", async () => {
  const { data } = useAuthStore.getState();
  useAuthStore.setState({ data: { ...data, token: token(900) } });
  const router = montar();
  // Um aviso que a tela anterior deixou aberto
  act(() => void toast.loading("Salvando…"));
  // ... e mais do que cabe na tela: o resto espera na fila
  act(() => [1, 2, 3, 4].forEach((n) => toast.error(`Erro antigo ${n}`)));

  vi.spyOn(Date, "now").mockReturnValue(Date.now() + 20 * 60 * 1000);
  await act(() => router.navigate(`/dashboard/estudo/${ID}`));

  await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
  // Dá tempo de os avisos a mais aparecerem, se houver
  await act(() => new Promise((r) => setTimeout(r, 300)));
  // O jsdom não anima: a vaga na tela só abre quando a animação de saída termina
  document
    .querySelectorAll(".Toastify__toast")
    .forEach((t) => fireEvent.animationEnd(t));
  await waitFor(() =>
    expect(avisos()).toEqual(["Sua sessão expirou. Entre de novo para continuar."]),
  );
  expect(router.state.location.search).toContain("aviso=sessao");
  expect(chamadas).toHaveBeenCalled();
});
