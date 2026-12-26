import { collaborator } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";

/** Resposta de `PATCH collaborator/:id/active` (tickets-documentacao, 02). */
export interface ResultadoDaAtivacao {
  actived: boolean;
  /** Todos os perfis depois da ação (066); vazio = sem perfil (inativado). */
  roles: { id: string; name: string }[];
  /** Reativou devolvendo as funções de antes da inativação. */
  funcaoRestaurada: boolean;
}

/** A pessoa está ativa em outro cursinho (tickets/077 03). */
export class ErroAtivaEmOutroCursinho extends Error {
  constructor(
    message: string,
    readonly cursinho: string,
  ) {
    super(message);
  }
}

/**
 * Ativa ou inativa com a intenção explícita — não alterna, então dois cliques
 * não invertem o estado. A recusa (403) traz o motivo, que vira o erro.
 */
export async function changeActive(
  token: string,
  id: string,
  actived: boolean,
): Promise<ResultadoDaAtivacao> {
  const response = await fetchWrapper(`${collaborator}/${id}/active`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ actived }),
  });
  const corpo = await response.json().catch(() => ({}));
  if (response.status !== 200) {
    if (corpo.code === "ACTIVE_IN_ANOTHER_PREP_COURSE" && corpo.prepCourseName) {
      throw new ErroAtivaEmOutroCursinho(corpo.message, corpo.prepCourseName);
    }
    throw new Error(
      corpo.message ?? "Erro ao tentar alterar informação de colaborador",
    );
  }
  return { ...corpo, actived: corpo.actived ?? actived };
}
