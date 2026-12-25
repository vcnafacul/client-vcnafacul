import type { DadosDoColaborador } from "@/components/colaborador/dadosDoColaborador";
import type { UserMe } from "@/types/user/userMe";
import fetchWrapper from "@/utils/fetchWrapper";
import { collaborator } from "../../urls";

/** A própria pessoa muda nome e telefone de colaborador (tickets/074 07). */
export async function updateMyCollaboratorData(
  token: string,
  dados: DadosDoColaborador,
): Promise<Omit<NonNullable<UserMe["dadosDoColaborador"]>, "ativo">> {
  const response = await fetchWrapper(`${collaborator}/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });
  const res = await response.json().catch(() => ({}));
  if (response.status !== 200) {
    const mensagem = Array.isArray(res.message)
      ? res.message.join(" ")
      : res.message;
    throw new Error(mensagem ?? "Não foi possível salvar seus dados.");
  }
  return res;
}
