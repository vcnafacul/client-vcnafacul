import { act, render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAuthStore } from "@/store/auth";
import fetchWrapper from "@/utils/fetchWrapper";
import ProtectedRoute from "./protectedRoute";

/*
  tickets/094: a rota protegida e o fetchWrapper reais. O refresh token vale uma
  vez só: a segunda renovação ao mesmo tempo é recusada e derrubava a sessão.
*/
const token = (segundos: number) =>
  `x.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + segundos, user: { id: "u1" }, roles: [] }))}.y`;
const VENCIDO = token(-60);
const NOVO = token(900);

const respostas = vi.fn();
const chamadas: { url: string; authorization?: string }[] = [];
const renovacoes = () => chamadas.filter((c) => c.url.endsWith("/user/refresh"));
const pedir = () =>
  fetchWrapper("https://api/materia", { headers: { Authorization: `Bearer ${VENCIDO}` } });

function Tela() {
  useEffect(() => {
    void pedir().then((r) => respostas(r.status));
  }, []);
  return <p>tela com login</p>;
}

beforeEach(() => {
  chamadas.length = 0;
  respostas.mockReset();
  vi.stubGlobal("location", { href: "", pathname: "/dashboard", search: "" });
  vi.stubGlobal("fetch", async (url: string, o?: { headers?: { Authorization?: string } }) => {
    chamadas.push({ url, authorization: o?.headers?.Authorization });
    if (!url.endsWith("/user/refresh")) return new Response("{}", { status: 200 });
    const primeira = renovacoes().length === 1;
    await new Promise((r) => setTimeout(r, 20));
    return primeira
      ? new Response(JSON.stringify({ access_token: NOVO, expires_in: 900 }), { status: 200 })
      : new Response("{}", { status: 401 });
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { data } = useAuthStore.getState();
  useAuthStore.setState({ data: { ...data, token: VENCIDO } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("⚠️ abrir a tela com o token vencido renova uma vez só, e a pessoa continua logada", async () => {
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route path="/dashboard" element={<ProtectedRoute><Tela /></ProtectedRoute>} />
        <Route path="/login" element={<p>login</p>} />
      </Routes>
    </MemoryRouter>,
  );
  await waitFor(() => expect(respostas).toHaveBeenCalledWith(200));
  await act(() => new Promise((r) => setTimeout(r, 60)));

  // ⚠️ E quem ainda tem o token velho usa o do store, sem renovar de novo
  await act(async () => void (await pedir()));

  expect(renovacoes()).toHaveLength(1);
  expect(chamadas.at(-1)).toEqual({ url: "https://api/materia", authorization: `Bearer ${NOVO}` });
  expect(screen.getByText("tela com login")).toBeInTheDocument();
  expect(useAuthStore.getState().data.token).toBe(NOVO);
});
