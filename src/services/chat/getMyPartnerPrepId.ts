import { chatMyPartnerPrep } from "../urls";
import fetchWrapper from "@/utils/fetchWrapper";

export async function getMyPartnerPrepId(jwt: string): Promise<string | null> {
  const res = await fetchWrapper(chatMyPartnerPrep, {
    method: "GET",
    headers: { Authorization: `Bearer ${jwt}` },
  });
  if (!res.ok) return null;
  const body: { partnerPrepId: string | null } = await res.json();
  return body.partnerPrepId ?? null;
}
