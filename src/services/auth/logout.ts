import { logout as logoutUrl, logoutAll as logoutAllUrl } from "../urls";
import { servidorRecusouASessao } from "./refresh";

interface LogoutResponse {
  message: string;
}

/**
 * Faz logout do dispositivo atual, revogando o refresh token (via cookie)
 * O refresh token é enviado automaticamente via cookie e será limpo pelo servidor
 */
export async function logoutService(): Promise<LogoutResponse> {
  try {
    const response = await fetch(logoutUrl, {
      method: "POST",
      credentials: "include", // ✅ Envia cookie automaticamente
      // Termina mesmo se a página for trocada logo depois (window.location.href)
      keepalive: true,
    });

    if (!response.ok) {
      console.warn("Falha ao fazer logout no servidor");
    }

    // `await` aqui: corpo que não é JSON (502 em HTML do proxy) cai no catch
    return await response.json();
  } catch (error) {
    console.error("Erro ao fazer logout:", error);
    // Continua o logout mesmo com erro no servidor
    return { message: "Logout local realizado" };
  }
}

/**
 * Faz logout de todos os dispositivos do usuário
 * @param accessToken - Token de acesso válido (requer autenticação)
 */
export async function logoutAllService(
  accessToken: string
): Promise<LogoutResponse> {
  try {
    const response = await fetch(logoutAllUrl, {
      method: "POST",
      credentials: "include", // ✅ Envia cookie automaticamente
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error("Falha ao fazer logout de todos dispositivos");
    }

    return response.json();
  } catch (error) {
    console.error("Erro ao fazer logout de todos dispositivos:", error);
    throw error;
  }
}


/** Quanto a ida para o login espera o /logout (mesmo limite do push ao sair). */
export const LIMITE_DO_LOGOUT_MS = 2000;

/**
 * A renovação falhou e a pessoa vai para o login (tickets/070-06): se o servidor
 * não recusou a sessão (rede, 5xx, 429), o cookie ainda vale — revoga, senão quem
 * usar a máquina depois entra pela /auth/google. Com 401/403 não chama: o cookie
 * já foi trocado (outra aba) ou revogado, e o /logout derrubaria a outra aba.
 */
export async function encerrarSessaoQueNaoRenovou(erro: unknown): Promise<void> {
  if (servidorRecusouASessao(erro)) return;
  try {
    // Espera no máximo LIMITE_DO_LOGOUT_MS: api travada não segura a ida para o login
    // (o keepalive deixa o /logout terminar depois da navegação)
    await Promise.race([
      logoutService(),
      new Promise((r) => setTimeout(r, LIMITE_DO_LOGOUT_MS)),
    ]);
  } catch (falha) {
    // Revogar é o melhor esforço: nunca impede deslogar e ir para o login
    console.error("Erro ao encerrar a sessão no servidor:", falha);
  }
}
