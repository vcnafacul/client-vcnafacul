import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { collaborator } from "../urls";
import { removeImageProfileCollaborator } from "./removeImageProfileCollaborator";

const fetchWrapper = vi.hoisted(() => vi.fn());
vi.mock("../../utils/fetchWrapper", () => ({ default: fetchWrapper }));

beforeEach(() => fetchWrapper.mockReset());
afterEach(() => vi.restoreAllMocks());

it("⚠️ chama a rota da própria foto — `/user/collaborator` não existe na api (096)", async () => {
  fetchWrapper.mockResolvedValue(new Response("true", { status: 200 }));
  await expect(removeImageProfileCollaborator("jwt")).resolves.toBe(true);
  expect(fetchWrapper).toHaveBeenCalledWith(`${collaborator}/photo`, {
    method: "DELETE",
    headers: { Authorization: "Bearer jwt" },
  });
});

it("erro que não é JSON: mensagem para a pessoa, não a do parser", async () => {
  fetchWrapper.mockResolvedValue(new Response("<html>", { status: 502 }));
  await expect(removeImageProfileCollaborator("jwt")).rejects.toThrow(
    "Não foi possível remover sua foto. Tente novamente.",
  );
});
