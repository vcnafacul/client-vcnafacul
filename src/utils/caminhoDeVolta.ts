import { DASH, SIMULADO_RESPONDER, SUPORTE } from "../routes/path";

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

/**
 * Por que a pessoa foi mandada ao login (tickets/070-06): abriu uma tela com login
 * sem estar logada (`entrar`) ou a sessão caiu e não renovou (`sessao`).
 */
export type AvisoDoLogin = "entrar" | "sessao";

export const AVISOS_DO_LOGIN: Record<AvisoDoLogin, string> = {
  entrar: "Entre para continuar.",
  sessao: "Sua sessão expirou. Entre de novo para continuar.",
};

/** O login com `?voltar=` para o endereço atual e o `?aviso=` do motivo. */
export function loginComVolta(
  login: string,
  voltar: string,
  aviso: AvisoDoLogin,
): string {
  return `${comVoltar(login, voltar)}&aviso=${aviso}`;
}

/** O `?aviso=` do login, se for um dos conhecidos. */
export function avisoDoLogin(search: string): AvisoDoLogin | null {
  const aviso = new URLSearchParams(search).get("aviso");
  // Comparação direta: `Object.hasOwn` não existe no Safari < 15.4 (alvo do build)
  return aviso === "entrar" || aviso === "sessao" ? aviso : null;
}

/**
 * As telas atrás do `ProtectedRoute` (PlatformRoutes). Quando a sessão cai numa
 * delas, a pessoa vai para o login e volta; numa página pública, fica onde está.
 */
export function ehTelaComLogin(pathname: string): boolean {
  return [DASH, SIMULADO_RESPONDER, SUPORTE].some(
    (tela) => pathname === tela || pathname.startsWith(`${tela}/`),
  );
}
