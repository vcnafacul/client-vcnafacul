/**
 * Ano do período para o comparativo (tickets/070): dois "Extensivo" de anos
 * diferentes ficavam iguais no gráfico. `inicio`/`fim` em `YYYY-MM-DD`.
 * - mesmo ano → "2025"; atravessa a virada → "2025–26";
 * - `null` quando o nome já traz o ano ("Extensivo 2025"), para não repetir.
 */
export function anoDoPeriodo(nome: string, inicio: string, fim: string): string | null {
  const de = inicio.slice(0, 4);
  const ate = fim.slice(0, 4);
  if (nome.includes(de)) return null;
  return de === ate ? de : `${de}–${ate.slice(2)}`;
}

/** Nome com o ano, para o tooltip: "Extensivo 2025". */
export function nomeComAno(nome: string, inicio: string, fim: string): string {
  const ano = anoDoPeriodo(nome, inicio, fim);
  return ano ? `${nome} ${ano}` : nome;
}
