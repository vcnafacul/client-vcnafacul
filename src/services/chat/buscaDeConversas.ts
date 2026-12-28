import type { ConversationDoc } from "@/services/firebase/conversations";

/** Busca da inbox: trecho do nome ou do e-mail de quem escreveu. */
export function conversaCombina(
  c: Pick<ConversationDoc, "userName" | "userEmail">,
  busca: string,
): boolean {
  const texto = busca.trim().toLowerCase();
  return [c.userName, c.userEmail].some((v) =>
    (v ?? "").toLowerCase().includes(texto),
  );
}
