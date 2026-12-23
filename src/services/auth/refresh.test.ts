import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshToken, servidorRecusouASessao } from "./refresh";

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
