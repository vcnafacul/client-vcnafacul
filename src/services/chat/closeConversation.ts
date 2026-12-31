import { chatConversationClose } from "../urls";
import fetchWrapper from "@/utils/fetchWrapper";

export async function closeConversation(
  jwt: string,
  conversationId: string,
): Promise<void> {
  const res = await fetchWrapper(chatConversationClose(conversationId), {
    method: "POST",
    headers: { Authorization: `Bearer ${jwt}` },
  });
  if (!res.ok) throw new Error("Falha ao encerrar conversa");
}
