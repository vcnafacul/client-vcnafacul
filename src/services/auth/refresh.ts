import { refresh as refreshUrl } from "../urls";

interface RefreshTokenResponse {
  access_token: string;
  expires_in: number;
}

/**
 * Renova o access token usando o refresh token (via cookie httpOnly)
 * O refresh token é enviado automaticamente via cookie
 * @returns Nova resposta com access_token (refresh_token atualizado no cookie)
 */
export async function refreshToken(): Promise<RefreshTokenResponse> {
  const response = await fetch(refreshUrl, {
    method: "POST",
    credentials: "include", // ✅ Envia cookie automaticamente
  });

  if (!response.ok) {
    // O status diz se o servidor recusou a sessão (401/403) ou só falhou (5xx, 429)
    throw Object.assign(new Error("Falha ao renovar token"), {
      status: response.status,
    });
  }

  return response.json();
}


/**
 * O servidor recusou o refresh token (401/403): a sessão já acabou lá. Erro de
 * rede, 5xx ou 429 não dizem isso — o cookie pode continuar valendo.
 */
export function servidorRecusouASessao(erro: unknown): boolean {
  const status = (erro as { status?: number } | null)?.status;
  return status === 401 || status === 403;
}
