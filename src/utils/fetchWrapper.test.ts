import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registrarAparelho } from "@/services/push/api";
import fetchWrapper, { calarSessaoEncerrada } from "./fetchWrapper";

const refreshToken = vi.hoisted(() => vi.fn());
vi.mock("../services/auth/refresh", () => ({ refreshToken }));

const encerrarSessaoQueNaoRenovou = vi.hoisted(() => vi.fn());
vi.mock("../services/auth/logout", () => ({ encerrarSessaoQueNaoRenovou }));

const logout = vi.hoisted(() => vi.fn());
const doAuth = vi.hoisted(() => vi.fn());
vi.mock("../store/auth", () => ({
  useAuthStore: { getState: () => ({ logout, doAuth, data: {} }) },
}));

/** Numa tela com login a promessa não termina (tickets/093): nem resolve nem falha. */
async function naoTermina(promessa: Promise<unknown>) {
  const terminou = vi.fn();
  promessa.then(terminou, terminou);
  await new Promise((r) => setTimeout(r, 20));
  expect(terminou).not.toHaveBeenCalled();
}

/** Token que não expira (exp em 2100), para não cair na renovação prévia. */
const TOKEN = `x.${btoa(JSON.stringify({ exp: 4102444800 }))}.y`;

describe("fetchWrapper — 401", () => {
  const fetchMock = vi.fn();
  const location = { href: "/", pathname: "/dashboard/turmas", search: "?p=2" };

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("location", location);
    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 401 }));
    refreshToken.mockReset().mockRejectedValue(new Error("Falha ao renovar token"));
    logout.mockReset();
    encerrarSessaoQueNaoRenovou.mockReset().mockResolvedValue(undefined);
    location.href = "/";
    location.pathname = "/dashboard/turmas";
    location.search = "?p=2";
  });

  afterEach(() => vi.unstubAllGlobals());

  it("⚠️ sem token só devolve o 401 — não renova nem manda para /logoff (laço home ↔ /logoff)", async () => {
    const res = await fetchWrapper("https://api/content/summary", { method: "GET" });

    expect(res.status).toBe(401);
    expect(refreshToken).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
    expect(location.href).toBe("/");
  });

  it("com token, renovação falhou → desloga e vai para o login com volta à tela (070-06)", async () => {
    await naoTermina(
      fetchWrapper("https://api/user/me", {
        method: "GET",
        headers: { Authorization: `Bearer ${TOKEN}` },
      }),
    );

    expect(refreshToken).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalledTimes(1);
    expect(location.href).toBe("/login?voltar=%2Fdashboard%2Fturmas%3Fp%3D2&aviso=sessao");
    // o servidor decide se ainda precisa revogar (070-06, precheck 02)
    expect(encerrarSessaoQueNaoRenovou).toHaveBeenCalledWith(expect.any(Error));
    // desloga antes de revogar: sem token velho no store enquanto o /logout responde
    expect(logout.mock.invocationCallOrder[0]).toBeLessThan(
      encerrarSessaoQueNaoRenovou.mock.invocationCallOrder[0],
    );
  });

  it("⚠️ renova com token sem dados pessoais e refaz a requisição (073/01)", async () => {
    const novo = `x.${btoa(
      JSON.stringify({
        exp: 4102444800,
        user: { id: "u1", email: "ana@teste.com", nickname: "Aninha", birthday: null, state: null },
        roles: [1],
        profiles: ["common"],
      }),
    )}.y`;
    refreshToken.mockReset().mockResolvedValue({ access_token: novo });
    doAuth.mockReset();
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));

    const res = await fetchWrapper("https://api/user/me", {
      method: "GET",
      headers: { Authorization: `Bearer ${TOKEN}` },
    });

    expect(res.status).toBe(200);
    expect(doAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        token: novo,
        user: expect.objectContaining({ email: "ana@teste.com", nickname: "Aninha" }),
      }),
    );
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe(`Bearer ${novo}`);
    expect(logout).not.toHaveBeenCalled();
  });

  it("token já vencido antes da requisição e a renovação falha: nem chama a api, vai para o login", async () => {
    const VENCIDO = `x.${btoa(JSON.stringify({ exp: 1000000000 }))}.y`;
    await naoTermina(
      fetchWrapper("https://api/user/me", {
        method: "GET",
        headers: { Authorization: `Bearer ${VENCIDO}` },
      }),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(encerrarSessaoQueNaoRenovou).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalledTimes(1);
    expect(location.href).toBe("/login?voltar=%2Fdashboard%2Fturmas%3Fp%3D2&aviso=sessao");
  });

  it.each(["/", "/cursinho/inscricao/abc", "/login"])(
    "a sessão cai na página pública %s: só desloga, a pessoa fica onde está",
    async (pathname) => {
      location.pathname = pathname;
      location.search = "";
      await expect(
        fetchWrapper("https://api/notificacoes", {
          method: "GET",
          headers: { Authorization: `Bearer ${TOKEN}` },
        }),
      ).rejects.toThrow("Falha ao renovar token");
      expect(logout).toHaveBeenCalledTimes(1);
      expect(location.href).toBe("/");
    },
  );

  it("⚠️ encerrar a sessão no servidor falhar não impede deslogar e ir para o login", async () => {
    encerrarSessaoQueNaoRenovou.mockRejectedValue(new SyntaxError("Unexpected token <"));
    await naoTermina(
      fetchWrapper("https://api/user/me", {
        method: "GET",
        headers: { Authorization: `Bearer ${TOKEN}` },
      }),
    );
    expect(logout).toHaveBeenCalledTimes(1);
    expect(location.href).toBe("/login?voltar=%2Fdashboard%2Fturmas%3Fp%3D2&aviso=sessao");
  });

  it("⚠️ as que esperavam a mesma renovação também não viram erro na tela (093)", async () => {
    const pedir = () =>
      fetchWrapper("https://api/materia", {
        headers: { Authorization: `Bearer ${TOKEN}` },
      });
    await naoTermina(Promise.race([pedir(), pedir(), pedir()]));
    expect(refreshToken).toHaveBeenCalledTimes(1);
  });

  it("⚠️ a pessoa já foi para o login quando a renovação falha: o erro também não aparece (093)", async () => {
    logout.mockImplementation(() => (location.pathname = "/login"));
    await naoTermina(
      fetchWrapper("https://api/materia", { headers: { Authorization: `Bearer ${TOKEN}` } }),
    );
  });

  it("⚠️ token vazio (o store já foi limpo) numa tela com login: não chama a api nem quebra (093)", async () => {
    await naoTermina(
      fetchWrapper("https://api/materia", { headers: { Authorization: "Bearer " } }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refreshToken).not.toHaveBeenCalled();
  });

  it("token vazio numa página pública: vai como anônima, sem renovar (093)", async () => {
    location.pathname = "/";
    const res = await fetchWrapper("https://api/news", {
      headers: { "X-Outro": "1", Authorization: "Bearer " },
    });
    expect(res.status).toBe(401);
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "X-Outro": "1" });
    expect(refreshToken).not.toHaveBeenCalled();
  });

  it("⚠️ erro que não é de sessão continua chegando à tela (093)", async () => {
    fetchMock.mockReset().mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(
      fetchWrapper("https://api/materia", {
        method: "POST",
        headers: { Authorization: `Bearer ${TOKEN}` },
      }),
    ).rejects.toThrow("Failed to fetch");
    expect(logout).not.toHaveBeenCalled();
  });

  it("⚠️ saiu para uma página pública no meio da renovação: o erro sobe, ninguém fica esperando (093)", async () => {
    logout.mockImplementation(() => (location.pathname = "/"));
    await expect(
      fetchWrapper("https://api/materia", { headers: { Authorization: `Bearer ${TOKEN}` } }),
    ).rejects.toThrow("Falha ao renovar token");
  });

  it("⚠️ o registro do push termina com o erro mesmo numa tela com login; quem clicou não o vê (093)", async () => {
    const registro = registrarAparelho(
      { token: "fcm", platform: "desktop", standalone: false, userAgent: "" },
      TOKEN,
    );
    const erro = await registro.catch((e: unknown) => e);
    expect(erro).toMatchObject({ message: "Falha ao renovar token" });

    await naoTermina(calarSessaoEncerrada(erro));
    await expect(calarSessaoEncerrada(new Error("outro"))).rejects.toThrow("outro");
  });
});
