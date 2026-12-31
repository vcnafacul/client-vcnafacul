import { chatConversationOpen } from "../urls";
import fetchWrapper from "@/utils/fetchWrapper";

export interface ConversationMetadata {
  page: string;
  userAgent: string;
  device: "mobile" | "desktop";
  browser: string;
}

interface InscriptionContext {
  inscriptionCourseId?: string;
  declaredInterestInscriptionCourseId?: string;
}

export class CooldownError extends Error {
  constructor(public readonly retryAfterSeconds: number) {
    super("cooldown");
  }
}

export async function openConversation(
  jwt: string,
  metadata: ConversationMetadata,
  inscriptionContext?: InscriptionContext,
): Promise<{ id: string }> {
  const res = await fetchWrapper(chatConversationOpen, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ metadata, ...inscriptionContext }),
  });
  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    throw new CooldownError(body.retryAfterSeconds ?? 60);
  }
  if (!res.ok) throw new Error("Falha ao abrir conversa");
  return res.json();
}
