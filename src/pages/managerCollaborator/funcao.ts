import { perfilPrincipal, type PerfilResumo } from "@/lib/perfis";

type PerfilDaApi = { id: string | null; name: string } | null | undefined;

/**
 * A função (perfil principal) de um colaborador, pelo que a api manda
 * (tickets/066 06). `roles` manda: vazio = sem perfil (inativo, 05a). Sem a
 * lista (api antiga), o `role` — que sem perfil vem `null` ou
 * `{ id: null, name: 'Sem perfil' }` e por isso não serve de função.
 */
export function funcaoDoColaborador(dados: {
  role?: PerfilDaApi;
  roles?: PerfilResumo[];
}): PerfilResumo | null {
  if (dados.roles) return perfilPrincipal(dados.roles);
  return dados.role?.id ? { id: dados.role.id, name: dados.role.name } : null;
}

/**
 * A função depois de ativar/inativar: a da resposta; resposta sem nada sobre
 * perfil (api anterior ao card 02 da documentação) mantém a atual.
 */
export function funcaoDepoisDaAtivacao(
  r: { role?: PerfilDaApi; roles?: PerfilResumo[] },
  atual: PerfilResumo | null,
): PerfilResumo | null {
  if (r.roles === undefined && r.role === undefined) return atual;
  return funcaoDoColaborador(r);
}

/**
 * tickets/066 08a: todos os perfis do colaborador, em ordem de nome (como a api
 * manda). Sem a lista (api antiga), o `role`, se for um perfil de verdade.
 */
export function perfisDoColaborador(dados: {
  role?: PerfilDaApi;
  roles?: PerfilResumo[];
}): PerfilResumo[] {
  if (dados.roles) return dados.roles;
  const principal = funcaoDoColaborador(dados);
  return principal ? [principal] : [];
}

/** Os perfis depois de ativar/inativar; resposta sem perfil mantém os atuais. */
export function perfisDepoisDaAtivacao(
  r: { role?: PerfilDaApi; roles?: PerfilResumo[] },
  atuais: PerfilResumo[],
): PerfilResumo[] {
  if (r.roles === undefined && r.role === undefined) return atuais;
  return perfisDoColaborador(r);
}
