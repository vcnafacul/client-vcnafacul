/**
 * O texto de ajuda de uma pergunta do formulário, pronto para mostrar
 * (tickets/065-04a), ou `null` quando não há.
 *
 * ⚠️ "undefined" e "null" contam como vazio: a cópia de pergunta no ms de
 * formulários gravava o texto "undefined" quando a original não tinha ajuda.
 */
export function textoDeAjuda(helpText?: string | null): string | null {
  const texto = helpText?.trim();
  if (!texto || texto === "undefined" || texto === "null") return null;
  return texto;
}
