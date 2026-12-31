import { chatConversationRead } from "../urls";
import fetchWrapper from "@/utils/fetchWrapper";

export async function markRead(
  jwt: string,
  conversationId: string,
): Promise<void> {
  const res = await fetchWrapper(chatConversationRead(conversationId), {
    method: "POST",
    headers: { Authorization: `Bearer ${jwt}` },
  });
  if (!res.ok) throw new Error("Falha ao marcar como lida");
}
