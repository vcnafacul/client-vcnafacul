import { perfilPrincipal, type PerfilResumo } from "@/lib/perfis";

/**
 * tickets/066 09a: só a lista `roles` da api (o `role` único saiu); vazio =
 * sem perfil (inativo, 05a).
 */
type ComPerfis = { roles?: PerfilResumo[] };

/** A função principal de um colaborador, ou `null` sem perfil. */
export function funcaoDoColaborador(dados: ComPerfis): PerfilResumo | null {
  return perfilPrincipal(dados.roles ?? []);
}

/**
 * A função depois de ativar/inativar: a da resposta; resposta sem a lista
 * mantém a atual.
 */
export function funcaoDepoisDaAtivacao(
  r: ComPerfis,
  atual: PerfilResumo | null,
): PerfilResumo | null {
  return r.roles === undefined ? atual : funcaoDoColaborador(r);
}

/** tickets/066 08a: todos os perfis do colaborador, em ordem de nome. */
export function perfisDoColaborador(dados: ComPerfis): PerfilResumo[] {
  return dados.roles ?? [];
}

/** Os perfis depois de ativar/inativar; resposta sem a lista mantém os atuais. */
export function perfisDepoisDaAtivacao(
  r: ComPerfis,
  atuais: PerfilResumo[],
): PerfilResumo[] {
  return r.roles === undefined ? atuais : r.roles;
}
