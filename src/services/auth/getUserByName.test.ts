import { expect, it, vi } from "vitest";
import { getUserByName } from "./getUserByName";

const fetchWrapper = vi.hoisted(() => vi.fn());
vi.mock("@/services/urls", () => ({ user: "https://api/user" }));
vi.mock("@/utils/fetchWrapper", () => ({ default: fetchWrapper }));

it("conta sem apelido aparece pelo e-mail, e não quebra quem usa o nome", async () => {
  fetchWrapper.mockResolvedValue({
    status: 200,
    json: async () => [
      { id: "1", name: null, email: "a@x.com" },
      { id: "2", name: "Bia", email: "b@x.com" },
    ],
  });
  const achados = await getUserByName("t", "x.com");
  expect(achados.map((u) => u.name)).toEqual(["a@x.com", "Bia"]);
});
