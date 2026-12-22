/**
 * tickets/066: um usuário tem vários perfis (`roles`) — ou nenhum. Sem perfil
 * é aluno (card 05a): a api grava nada, em vez do perfil `aluno`.
 */

export interface PerfilResumo {
  id: string;
  name: string;
}

/** Valor do filtro "Sem perfil" da tela de usuários (`GET /user?roleId=`). */
export const SEM_PERFIL = "sem-perfil";

/** Como "sem perfil" aparece onde a pessoa é vista como usuário da plataforma. */
export const ALUNO_SEM_PERFIL = "Aluno (sem perfil)";

/**
 * Os nomes dos perfis, na ordem da api (o principal primeiro), ou `vazio`
 * quando não há nenhum. ⚠️ Lê `roles`; o `role`/`roleName` antigo da api vem
 * `{ id: null, name: 'Sem perfil' }` sem perfil e sai no card 09.
 */
export function nomeDosPerfis(
  roles: PerfilResumo[] | null | undefined,
  vazio: string = ALUNO_SEM_PERFIL,
): string {
  const nomes = (roles ?? []).map((r) => r.name).filter(Boolean);
  return nomes.length ? nomes.join(", ") : vazio;
}

/** O perfil principal (o primeiro da api), ou `null` sem perfil. */
export function perfilPrincipal(
  roles: PerfilResumo[] | null | undefined,
): PerfilResumo | null {
  return roles?.[0] ?? null;
}
