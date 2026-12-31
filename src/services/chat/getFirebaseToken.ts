import { firebaseToken } from "../urls";
import fetchWrapper from "@/utils/fetchWrapper";

export async function getFirebaseToken(jwt: string): Promise<string> {
  const res = await fetchWrapper(firebaseToken, {
    method: "POST",
    headers: { Authorization: `Bearer ${jwt}` },
  });
  if (!res.ok) throw new Error("Falha ao obter token Firebase");
  const json = await res.json();
  return json.token;
}
