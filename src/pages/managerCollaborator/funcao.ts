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
