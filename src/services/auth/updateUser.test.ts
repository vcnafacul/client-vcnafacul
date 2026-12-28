import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthUpdate } from "../../store/auth";
import { updateUser } from "./updateUser";

// o fetchWrapper decodifica o JWT para renovar; aqui só importa a resposta
const fetchWrapper = vi.hoisted(() => vi.fn());
vi.mock("../../utils/fetchWrapper", () => ({ default: fetchWrapper }));

const resposta = (status: number, corpo: unknown) =>
  ({ ok: status < 400, status, json: async () => corpo }) as Response;

describe("services/auth/updateUser", () => {
  afterEach(() => fetchWrapper.mockReset());

  it("⚠️ 403 com matrícula ativa (068/07): mostra o motivo da api", async () => {
    const motivo =
      "Seus dados cadastrais ficam com o cursinho enquanto a matrícula estiver ativa.";
    fetchWrapper.mockResolvedValue(resposta(403, { message: motivo }));
    await expect(updateUser("tok", {} as AuthUpdate)).rejects.toThrow(motivo);
  });

  it("304 (nada mudou, ex.: só um espaço a mais) não é erro", async () => {
    fetchWrapper.mockResolvedValue(resposta(304, null));
    await expect(updateUser("tok", { nickname: "Ana" })).resolves.toBeUndefined();
  });

  it("outros erros seguem com a mensagem genérica", async () => {
    fetchWrapper.mockResolvedValue(resposta(500, { message: "stack interna" }));
    await expect(updateUser("tok", {} as AuthUpdate)).rejects.toThrow(
      "Erro ao atualizar informações do Usuário",
    );
  });
});
