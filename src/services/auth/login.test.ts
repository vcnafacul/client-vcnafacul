import { afterEach, expect, it, vi } from "vitest";
import Login from "./login";

afterEach(() => vi.unstubAllGlobals());

it("⚠️ entra com token sem dados pessoais (073/01)", async () => {
  const user = { id: "u1", email: "ana@teste.com", nickname: "Aninha" };
  const access_token = `x.${btoa(JSON.stringify({ user, roles: [], profiles: ["common"] }))}.y`;
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(JSON.stringify({ access_token }), { status: 200 })),
  );

  const sessao = await Login("ana@teste.com", "senha");

  expect(sessao.token).toBe(access_token);
  expect(sessao.user).toMatchObject(user);
});
