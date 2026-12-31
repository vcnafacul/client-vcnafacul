/* eslint-disable @typescript-eslint/no-explicit-any */
import { LOGIN_PATH } from "../routes/path";
import { encerrarSessaoQueNaoRenovou } from "../services/auth/logout";
import { refreshToken } from "../services/auth/refresh";
import { useAuthStore } from "../store/auth";
import { decoderUser } from "./decodedUser";
import {
  buildFrontendErrorPayload,
  sendFrontendError,
} from "./sendFrontendError";
import { ehTelaComLogin, loginComVolta } from "./caminhoDeVolta";
import { tokenIsExpired } from "./tokenIsExpired";

/**
 * A sessão caiu no meio do uso (o refresh falhou): encerra no servidor se
 * preciso e desloga (tickets/070-06). Numa tela com login, vai para o login com
 * volta para ela; numa página pública (home, cursinho, inscrição — o sino do
 * cabeçalho chama a api), a pessoa fica onde está, agora sem login. Antes ia
 * para o /logoff → home.
 */
async function sessaoCaiu(erro: unknown) {
  // Desloga antes de revogar: sem o token velho no store, as requisições que
  // chegam enquanto o /logout responde não tentam renovar de novo
  useAuthStore.getState().logout();
  try {
    await encerrarSessaoQueNaoRenovou(erro);
  } catch {
    // Revogar é o melhor esforço: ir para o login acontece sempre
  }
  const { pathname, search } = window.location;
  if (ehTelaComLogin(pathname)) {
    window.location.href = loginComVolta(LOGIN_PATH, pathname + search, "sessao");
  }
}

/** Os erros de uma renovação que falhou: a sessão acabou, não a requisição. */
const errosDeSessao = new WeakSet<object>();

/** `Bearer ` sem token: o store já foi limpo (sessão caiu) ou nunca houve login. */
function semToken(authorization: string): boolean {
  return !authorization.replace(/^Bearer/, "").trim();
}

/** Retorna true se o erro é um AbortError (request cancelado intencionalmente). */
function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

/** Reporta erro de rede ao backend (requisição falhou antes de chegar ao servidor). */
function reportFetchError(err: unknown, url: string, method: string): void {
  if (url.includes("/frontend-errors")) return;
  if (isAbortError(err)) return;
  const message = err instanceof Error ? err.message : String(err);
  const token = useAuthStore.getState()?.data?.token ?? null;
  const payload = buildFrontendErrorPayload({
    errorType: "FETCH_ERROR",
    message,
    origin: "fetchWrapper",
    // sem a query: a busca de pessoas leva o e-mail digitado
    request: { method: method || "GET", url: url.split("?")[0] },
    errorDetail: err instanceof Error ? err.stack : undefined,
  });
  sendFrontendError(payload, token);
}

const RETRY_DELAYS = [500, 1500];

/** Executa fetch com retry automático para GETs que falham por erro de rede. */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
): Promise<Response> {
  const method = (options.method ?? "GET").toUpperCase();

  // Só faz retry para GET (idempotente)
  if (method !== "GET") {
    return fetch(url, options);
  }

  let lastError: unknown;
  // Tentativa inicial + retries
  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
    try {
      return await fetch(url, options);
    } catch (err) {
      lastError = err;
      // Não faz retry se foi abort intencional
      if (isAbortError(err)) throw err;
      // Não faz retry se não há mais tentativas
      if (attempt >= RETRY_DELAYS.length) break;
      await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
    }
  }
  throw lastError;
}

// Flag para evitar múltiplas renovações simultâneas
let isRefreshing = false;

// Fila de requisições que falharam durante renovação
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
  request: { url: string; options: any };
}> = [];

/**
 * Processa a fila de requisições após renovação
 */
const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach(async (promise) => {
    if (error) {
      promise.reject(error);
    } else {
      try {
        // Atualiza o token na requisição e tenta novamente
        const updatedOptions = {
          ...promise.request.options,
          headers: {
            ...promise.request.options.headers,
            Authorization: `Bearer ${token}`,
          },
        };
        const response = await fetch(promise.request.url, updatedOptions);
        promise.resolve(response);
      } catch (err) {
        reportFetchError(
          err,
          promise.request.url,
          promise.request.options?.method ?? "GET",
        );
        promise.reject(err);
      }
    }
  });

  failedQueue = [];
};

/**
 * Executa o refresh e atualiza o store com as permissões atualizadas do JWT
 */
async function doRefreshAndUpdateStore(): Promise<string> {
  const refreshResponse = await refreshToken().catch((erro) => {
    if (erro instanceof Object) errosDeSessao.add(erro);
    throw erro;
  });
  const store = useAuthStore.getState();
  store.doAuth(decoderUser(refreshResponse.access_token));
  return refreshResponse.access_token;
}

/**
 * ⚠️ Só as de `/user`: `/student-course/reset-student`, `/content/reset/:id` e
 * `.../analytics/simulado/refresh` também precisam renovar (tickets/095).
 */
const ROTAS_DE_AUTENTICACAO = /\/user\/(login|refresh|forgot|reset)(?=[/?]|$)/;

/**
 * Faz a requisição, renovando o token vencido ou recusado antes de desistir.
 *
 * Direto, só para quem precisa saber que a sessão acabou: um registro guardado
 * fora da tela (o do push) ficaria preso à espera (ver `fetchWrapper`).
 */
export const requisitar = async (url: string, options?: any): Promise<Response> => {
  // Evita renovar em endpoints de autenticação
  const isAuthEndpoint = ROTAS_DE_AUTENTICACAO.test(url);

  // SEMPRE inclui credentials para enviar/receber cookies
  const { semRepetir, ...opcoes } = options ?? {};
  const fetchOptions = {
    ...opcoes,
    credentials: "include" as RequestCredentials,
  };

  // Quem ainda tem o token velho usa o que já foi renovado (tickets/094)
  if (!isAuthEndpoint && fetchOptions.headers?.Authorization) {
    const atual = useAuthStore.getState().data?.token;
    if (tokenIsExpired(fetchOptions.headers.Authorization) && !tokenIsExpired(atual)) {
      fetchOptions.headers = { ...fetchOptions.headers, Authorization: `Bearer ${atual}` };
    }
  }

  // Verifica se token está expirado antes da requisição
  if (
    !isAuthEndpoint &&
    fetchOptions.headers?.Authorization &&
    tokenIsExpired(fetchOptions.headers.Authorization)
  ) {
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject, request: { url, options: fetchOptions } });
      });
    }

    isRefreshing = true;

    try {
      const newToken = await doRefreshAndUpdateStore();

      if (fetchOptions?.headers) {
        fetchOptions.headers.Authorization = `Bearer ${newToken}`;
      }

      processQueue(null, newToken);
      isRefreshing = false;
    } catch (error) {
      console.error("❌ Erro ao renovar token:", error);
      isRefreshing = false;
      processQueue(error as Error, null);

      await sessaoCaiu(error);
      throw error;
    }
  }

  // Faz a requisição com retry para GETs
  let response: Response;
  try {
    response = await (semRepetir ? fetch : fetchWithRetry)(url, fetchOptions);
  } catch (err) {
    reportFetchError(err, url, fetchOptions?.method ?? "GET");
    throw err;
  }

  // Verifica se recebeu 401 (não autorizado)
  // ⚠️ Só renova (e desloga) quem mandou token. Requisição anônima com 401 —
  // ex.: a home sem login — mandava para /logoff, que volta para a home, que
  // repete a requisição: a tela ficava trocando sem parar.
  if (
    response.status === 401 &&
    !isAuthEndpoint &&
    options?.headers?.Authorization
  ) {
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject, request: { url, options: fetchOptions } });
      });
    }

    isRefreshing = true;

    try {
      const newToken = await doRefreshAndUpdateStore();

      processQueue(null, newToken);

      const updatedOptions = {
        ...fetchOptions,
        headers: {
          ...fetchOptions?.headers,
          Authorization: `Bearer ${newToken}`,
        },
      };

      isRefreshing = false;
      try {
        return await fetch(url, updatedOptions);
      } catch (retryErr) {
        reportFetchError(
          retryErr,
          url,
          updatedOptions?.method ?? fetchOptions?.method ?? "GET",
        );
        throw retryErr;
      }
    } catch (error) {
      console.error("❌ Erro ao renovar token após 401:", error);
      isRefreshing = false;
      processQueue(error as Error, null);

      await sessaoCaiu(error);

      throw error;
    }
  }

  return response;
};

const semFim = () => new Promise<never>(() => {});

/**
 * A sessão acabou e a pessoa está indo para o login (ou já chegou): espera sem
 * fim, em vez de falhar. Qualquer outro erro, ou quem saiu para uma página
 * pública no meio da renovação, segue com o erro.
 */
export async function calarSessaoEncerrada(erro: unknown): Promise<never> {
  const { pathname } = window.location;
  const vaiParaOLogin = ehTelaComLogin(pathname) || pathname === LOGIN_PATH;
  if (vaiParaOLogin && erro instanceof Object && errosDeSessao.has(erro)) return semFim();
  throw erro;
}

/**
 * Wrapper para fetch com renovação automática de token
 * Envia cookies automaticamente (refresh token via httpOnly cookie)
 *
 * ⚠️ Numa tela com login, se a sessão acabou, a promessa **não termina**
 * (tickets/093): a pessoa já está indo para o login, que diz o motivo, e a tela
 * que pediu mostraria a falha da renovação como se fosse um erro dela.
 * @param url - URL da requisição
 * @param options - Opções do fetch, mais `semRepetir`: não repete o GET que
 * falhou por rede (para o GET que tem efeito)
 * @returns Promise com Response
 */
const fetchWrapper = async (url: string, options?: any): Promise<Response> => {
  // Lido antes: quando a renovação falha, a pessoa já pode estar no login
  const telaComLogin = ehTelaComLogin(window.location.pathname);

  const authorization = options?.headers?.Authorization;
  if (typeof authorization === "string" && semToken(authorization)) {
    if (telaComLogin) return semFim();
    // Página pública sem login: vai como anônima, em vez de quebrar ao ler o token
    const headers = { ...options.headers };
    delete headers.Authorization;
    return requisitar(url, { ...options, headers });
  }

  try {
    return await requisitar(url, options);
  } catch (erro) {
    if (telaComLogin) return calarSessaoEncerrada(erro);
    throw erro;
  }
};

export default fetchWrapper;
