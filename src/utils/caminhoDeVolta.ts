/**
 * O `?voltar=` do login (tickets/065-01): para onde a pessoa volta depois de
 * entrar. ⚠️ Só caminho interno (`/…`): `//site` e `/\site` saem do domínio.
 */
export function caminhoDeVolta(search: string): string | null {
  const voltar = new URLSearchParams(search).get("voltar");
  if (!voltar || !voltar.startsWith("/")) return null;
  if (voltar.startsWith("//") || voltar.startsWith("/\\")) return null;
  return voltar;
}

/** O caminho com `?voltar=`, ou igual quando não há para onde voltar. */
export function comVoltar(caminho: string, voltar?: string | null): string {
  return voltar ? `${caminho}?voltar=${encodeURIComponent(voltar)}` : caminho;
}
