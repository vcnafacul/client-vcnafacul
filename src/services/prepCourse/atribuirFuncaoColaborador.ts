import type { PerfilResumo } from "@/lib/perfis";
import fetchWrapper from "../../utils/fetchWrapper";
import { partnerPrepCourse } from "../urls";

/**
 * Troca as funções de um colaborador do cursinho (card 02 de
 * `convite-de-colaborador`; várias desde o tickets/066 08a).
 *
 * ⚠️ **No lugar do `user/updateRole`**, que ficou só para a plataforma. A
 * recusa (400/403) traz o motivo — e ele é o erro lançado, para a tela mostrar.
 * A api troca só as funções DESTE cursinho (D6) e devolve todos os perfis que
 * a pessoa ficou tendo.
 */
export async function atribuirFuncaoColaborador(
  userId: string,
  roleIds: string[],
  token: string,
): Promise<{ roles: PerfilResumo[] }> {
  const response = await fetchWrapper(`${partnerPrepCourse}/collaborator-role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ userId, roleIds }),
  });
  if (response.status === 200) {
    const corpo = await response.json().catch(() => ({}));
    return { roles: corpo.roles ?? [] };
  }
  const corpo = await response.json().catch(() => ({}));
  throw new Error(corpo.message ?? "Erro ao trocar a função do colaborador");
}
