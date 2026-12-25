/** As seções do Meu perfil (2026-10-19): menu à esquerda, abas no celular. */
export type SecaoDoPerfil = "dados" | "colaborador" | "frentes" | "notificacoes";

export const ROTULO_DA_SECAO: Record<SecaoDoPerfil, string> = {
  dados: "Dados pessoais",
  colaborador: "Colaborador",
  frentes: "Frentes de afinidade",
  notificacoes: "Notificações",
};

/**
 * Estudante não tem foto nem frentes: só dados e notificações. Colaborador
 * inativo não edita os dados de colaborador (tickets/074 07).
 */
export function secoesDoPerfil(
  ehColaborador: boolean,
  ativo: boolean,
): SecaoDoPerfil[] {
  if (!ehColaborador) return ["dados", "notificacoes"];
  return ativo
    ? ["dados", "colaborador", "frentes", "notificacoes"]
    : ["dados", "frentes", "notificacoes"];
}

/** `?secao=` da URL, se for uma seção que a pessoa tem; senão, dados. */
export function secaoDaUrl(
  valor: string | null,
  disponiveis: SecaoDoPerfil[],
): SecaoDoPerfil {
  return disponiveis.includes(valor as SecaoDoPerfil)
    ? (valor as SecaoDoPerfil)
    : "dados";
}
