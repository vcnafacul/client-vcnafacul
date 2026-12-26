import { EditRoleDto } from "@/dtos/roles/editRole";
import fetchWrapper from "../../utils/fetchWrapper";
import { partnerPrepCourse as url } from "../urls";

export async function updateRole(
  token: string,
  role: EditRoleDto
): Promise<void> {
  role.base = false;
  const response = await fetchWrapper(`${url}/role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(role),
  });
  // ⚠️ Toda recusa vira erro: antes o 403 passava como sucesso na tela.
  if (!response.ok) {
    const corpo = await response.json().catch(() => ({}));
    throw new Error(
      response.status < 500 && corpo.message
        ? corpo.message
        : "Erro ao editar função",
    );
  }
}
