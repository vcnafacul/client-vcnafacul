import { sendWaitingList } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";

export async function sendEmailWaitingList(
  inscriptionId: string,
  token: string
): Promise<void> {
  const response = await fetchWrapper(`${sendWaitingList}/${inscriptionId}`, {
    method: "GET",
    // ⚠️ É um GET que envia e-mail: repetir mandaria duas vezes (tickets/095)
    semRepetir: true,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (response.status !== 200) {
    throw new Error(`Ops, ocorreu um problema na requisição. Tente novamente!`);
  }
}
