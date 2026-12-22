import type { PerfilResumo } from "@/lib/perfis";
import fetchWrapper from "../../utils/fetchWrapper";
import { user } from "../urls";

/**
 * Troca os perfis **de plataforma** de um usuário (só o admin da plataforma;
 * tickets/066 08a). A api mantém os de cursinho (D6) e devolve todos os perfis
 * que a pessoa ficou tendo. A recusa (400/403) traz o motivo.
 */
export async function updateUserRole(
  userId: string,
  roleIds: string[],
  token: string,
): Promise<{ roles: PerfilResumo[] }> {
  const response = await fetchWrapper(`${user}/updateRole`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ userId, roleIds }),
  });

  if (response.status === 304 || response.status === 200) {
    const corpo = await response.json().catch(() => ({}));
    return { roles: corpo.roles ?? [] };
  }
  const corpo = await response.json().catch(() => ({}));
  throw new Error(corpo.message ?? "Erro ao tentar atualizar permissões");
}
