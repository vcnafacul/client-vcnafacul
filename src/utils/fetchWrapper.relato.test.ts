import { afterEach, expect, it, vi } from "vitest";
import fetchWrapper from "./fetchWrapper";

const sendFrontendError = vi.hoisted(() => vi.fn());
vi.mock("./sendFrontendError", async (original) => ({
  ...(await original<object>()),
  sendFrontendError,
}));

afterEach(() => vi.unstubAllGlobals());

it("⚠️ o relato de erro de rede vai sem a query (a busca de pessoas leva o e-mail)", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("rede")));
  await expect(
    fetchWrapper("https://api/user/busca?name=ana@x.com", { method: "POST" }),
  ).rejects.toThrow();
  expect(sendFrontendError).toHaveBeenCalledTimes(1);
  const [relato] = sendFrontendError.mock.calls[0];
  expect(relato.request.url).toBe("https://api/user/busca");
  expect(JSON.stringify(relato)).not.toContain("ana@x.com");
});
