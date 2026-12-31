import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIMITE_DA_ESPERA_MS, refreshToken, servidorRecusouASessao } from "./refresh";

/**
 * tickets/070-06: o status no erro do refresh decide se a sessão é revogada no
 * servidor (rede/5xx/429) ou não (401/403 — revogar derrubaria a outra aba).
 */
describe("refreshToken — status no erro", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  const falha = () => refreshToken().catch((e: unknown) => e);

  it.each([401, 403])("%s: o servidor recusou a sessão", async (status) => {
    fetchMock.mockResolvedValue(new Response(null, { status }));
    const erro = await falha();
    expect(erro).toMatchObject({ status });
    expect(servidorRecusouASessao(erro)).toBe(true);
  });

  it.each([429, 503])("%s: não recusou (o cookie pode valer)", async (status) => {
    fetchMock.mockResolvedValue(new Response(null, { status }));
    expect(servidorRecusouASessao(await falha())).toBe(false);
  });

  it("erro de rede: não recusou", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(servidorRecusouASessao(await falha())).toBe(false);
  });
});

/** tickets/094: o refresh token vale uma vez só. */
describe("refreshToken — uma por vez", () => {
  const fetchMock = vi.fn();
  /** Cada chamada responde quando o teste manda. */
  let responder: ((r: Response) => void)[];
  const ok = (access_token: string) => new Response(JSON.stringify({ access_token }));

  beforeEach(() => {
    responder = [];
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset().mockImplementation(() => new Promise((r) => responder.push(r)));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("⚠️ pedidas ao mesmo tempo: uma chamada, a mesma resposta para todos", async () => {
    const todas = Promise.all([refreshToken(), refreshToken()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    responder[0](ok("a"));
    expect((await todas).map((r) => r.access_token)).toEqual(["a", "a"]);
  });

  it("⚠️ a falha vai para todos, e a próxima renova de novo", async () => {
    const todas = Promise.allSettled([refreshToken(), refreshToken()]);
    responder[0](new Response(null, { status: 503 }));
    expect((await todas).map((r) => r.status)).toEqual(["rejected", "rejected"]);

    const outra = refreshToken();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    responder[1](ok("b"));
    expect((await outra).access_token).toBe("b");
  });

  it.each([
    ["deu certo", () => ok("velho")],
    ["falhou", () => new Response(null, { status: 503 })],
  ])("⚠️ `nova` espera a que está em andamento (%s) e faz a sua: traz as permissões de agora", async (_, primeira) => {
    const andamento = refreshToken().catch(() => null);
    const nova = refreshToken({ nova: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    responder[0](primeira());
    await andamento;
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    // Quem chega agora usa a nova
    const terceira = refreshToken();
    responder[1](ok("novo"));
    expect((await nova).access_token).toBe("novo");
    expect((await terceira).access_token).toBe("novo");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("⚠️ uma que nunca responde não prende as próximas: passado o limite, cada uma faz a sua", async () => {
    vi.useFakeTimers();
    try {
      void refreshToken();
      const nova = refreshToken({ nova: true });
      await vi.advanceTimersByTimeAsync(LIMITE_DA_ESPERA_MS - 1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      // O prazo da nova conta de quando ela sai: quem chega agora ainda a usa
      await vi.advanceTimersByTimeAsync(LIMITE_DA_ESPERA_MS - 1);
      void refreshToken();
      expect(fetchMock).toHaveBeenCalledTimes(2);
      responder[1](ok("nova"));
      expect((await nova).access_token).toBe("nova");

      void refreshToken(); // outra que não responde
      await vi.advanceTimersByTimeAsync(LIMITE_DA_ESPERA_MS);
      void refreshToken();
      expect(fetchMock).toHaveBeenCalledTimes(4);
      // Deixa o módulo sem nenhuma em andamento para os outros testes
      await vi.advanceTimersByTimeAsync(LIMITE_DA_ESPERA_MS);
    } finally {
      vi.useRealTimers();
    }
  });
});
