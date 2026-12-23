import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { encerrarSessaoQueNaoRenovou, LIMITE_DO_LOGOUT_MS } from "./logout";

/**
 * tickets/070-06: a sessão que não renovou vai para o login. Se o servidor não
 * recusou o refresh (rede, 5xx, 429), o cookie ainda vale e precisa ser revogado.
 */
describe("encerrarSessaoQueNaoRenovou", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
  });
  afterEach(() => vi.unstubAllGlobals());

  const erro = (status?: number) =>
    Object.assign(new Error("Falha ao renovar token"), status ? { status } : {});

  it.each([500, 429])("refresh falhou com %s: revoga no servidor", async (status) => {
    await encerrarSessaoQueNaoRenovou(erro(status));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      credentials: "include",
      keepalive: true, // termina mesmo com a página trocada logo depois
    });
  });

  it("erro de rede (sem status): revoga no servidor", async () => {
    await encerrarSessaoQueNaoRenovou(new TypeError("Failed to fetch"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([401, 403])(
    "servidor recusou (%s): não chama o /logout — derrubaria a outra aba",
    async (status) => {
      await encerrarSessaoQueNaoRenovou(erro(status));
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("⚠️ /logout com 502 em HTML (proxy com a api fora): não rejeita", async () => {
    fetchMock.mockResolvedValue(new Response("<html>502 Bad Gateway</html>", { status: 502 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(encerrarSessaoQueNaoRenovou(erro(502))).resolves.toBeUndefined();
  });

  it("⚠️ /logout que não responde: espera no máximo o limite", async () => {
    vi.useFakeTimers();
    fetchMock.mockReturnValue(new Promise(() => {}));
    let terminou = false;
    void encerrarSessaoQueNaoRenovou(erro(503)).then(() => (terminou = true));
    await vi.advanceTimersByTimeAsync(LIMITE_DO_LOGOUT_MS - 1);
    expect(terminou).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(terminou).toBe(true);
    vi.useRealTimers();
  });

  it("o /logout falhar não impede ir para o login", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(encerrarSessaoQueNaoRenovou(erro(500))).resolves.toBeUndefined();
  });
});
