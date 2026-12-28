import { user } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";

export interface SearchUser {
  id: string;
  name: string;
  email: string;
}

/** Só acha por e-mail; `name` no retorno é o apelido (tickets/073). */
export async function getUserByName(
  token: string,
  email: string
): Promise<SearchUser[]> {
  const url = new URL(`${user}/search-users-by-name`);
  url.searchParams.set("name", email);

  const res = await fetchWrapper(url.toString(), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status !== 200) {
    throw new Error("Erro ao buscar usuário");
  }
  const usuarios: SearchUser[] = await res.json();
  // a conta pode não ter apelido até ele virar obrigatório (073/05c)
  return usuarios.map((u) => ({ ...u, name: u.name || u.email }));
}
