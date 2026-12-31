import { cartaoResposta } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";

export async function baixarCartao(
  simuladoId: string,
  token: string,
): Promise<Blob> {
  const response = await fetchWrapper(`${cartaoResposta}/${simuladoId}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error("Erro ao baixar o cartão");
  }
  return response.blob();
}
