import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@/utils/fetchWrapper", () => ({ default: h.fetch }));
vi.mock("../../urls", () => ({ collaborator: "http://api/collaborator" }));

import { updateMyCollaboratorData } from "./update-my-data";

const dados = {
  firstName: "Bia",
  lastName: "Reis",
  useSocialName: false,
  phone: "11988887777",
};
const responder = (status: number, json: () => Promise<unknown>) =>
  h.fetch.mockResolvedValue({ status, json });

describe("updateMyCollaboratorData (074/07)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("PATCH em /collaborator/me, com o token e os dados, e devolve o que a api gravou", async () => {
    const gravado = { ...dados, socialName: null };
    responder(200, async () => gravado);
    expect(await updateMyCollaboratorData("tk", dados)).toEqual(gravado);
    const [url, opcoes] = h.fetch.mock.calls[0];
    expect(url).toBe("http://api/collaborator/me");
    expect(opcoes.method).toBe("PATCH");
    expect(opcoes.headers.Authorization).toBe("Bearer tk");
    expect(JSON.parse(opcoes.body)).toEqual(dados);
  });

  it.each([
    ["403 com texto", 403, async () => ({ message: "Só colaboradores ativos" }), "Só colaboradores ativos"],
    ["400 com lista", 400, async () => ({ message: ["Informe o nome.", "Informe o telefone."] }), "Informe o nome. Informe o telefone."],
    ["corpo que não é JSON", 502, () => Promise.reject(new SyntaxError("<html>")), "Não foi possível salvar seus dados."],
  ])("%s vira mensagem", async (_nome, status, json, mensagem) => {
    responder(status, json as () => Promise<unknown>);
    await expect(updateMyCollaboratorData("tk", dados)).rejects.toThrow(mensagem);
  });
});
