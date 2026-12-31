import { refresh as refreshUrl } from "../urls";

interface RefreshTokenResponse {
  access_token: string;
  expires_in: number;
}

async function renovar(): Promise<RefreshTokenResponse> {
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

let emAndamento: Promise<RefreshTokenResponse> | null = null;

/**
 * Renova o access token usando o refresh token (via cookie httpOnly)
 * O refresh token é enviado automaticamente via cookie
 *
 * ⚠️ Uma por vez (tickets/094): o refresh token vale uma vez só, e a segunda
 * chamada ao mesmo tempo podia ser recusada e derrubar uma sessão válida. Quem
 * pede com uma em andamento recebe a mesma resposta.
 * @param nova - espera a que estiver em andamento e faz outra: para quem acabou
 * de ganhar uma permissão, que a anterior pode não trazer
 * @returns Nova resposta com access_token (refresh_token atualizado no cookie)
 */
export function refreshToken({ nova = false } = {}): Promise<RefreshTokenResponse> {
  if (emAndamento && !nova) return emAndamento;
  const esta = (emAndamento ? emAndamento.then(renovar, renovar) : renovar()).finally(() => {
    if (emAndamento === esta) emAndamento = null;
  });
  emAndamento = esta;
  return esta;
}


/**
 * O servidor recusou o refresh token (401/403): a sessão já acabou lá. Erro de
 * rede, 5xx ou 429 não dizem isso — o cookie pode continuar valendo.
 */
export function servidorRecusouASessao(erro: unknown): boolean {
  const status = (erro as { status?: number } | null)?.status;
  return status === 401 || status === 403;
}
