import fetchWrapper from "../../utils/fetchWrapper";
import { collaborator } from "../urls";

/** O colaborador remove a própria foto. */
export async function removeImageProfileCollaborator(token: string): Promise<boolean> {
  const response = await fetchWrapper(`${collaborator}/photo`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status !== 200) {
    throw new Error("Não foi possível remover sua foto. Tente novamente.");
  }
  return response.json();
}
