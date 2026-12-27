import { emFrase } from "@/lib/perfis";
import type { DadosDoColaborador } from "@/components/colaborador/dadosDoColaborador";
import type { UserRegister } from "@/types/user/userRegister";
import fetchWrapper from "@/utils/fetchWrapper";
import { convitesColaborador } from "../urls";

export type SituacaoDoConvite = "pendente" | "expirado" | "aceito" | "cancelado";

/** O que a página do link mostra antes do login (cards 04 e 05). */
export interface ConvitePorToken {
  nomeCursinho: string;
  /** Montado aqui: todas as funções em frase ("Coordenador e Professor"). */
  funcao: string;
  /** As funções do convite (tickets/066 07b). */
  funcoes: string[];
  email: string;
  situacao: SituacaoDoConvite;
  expiraEm: string;
  temConta: boolean;
  /** `representative`: o convite é da administração (tickets/075 02). */
  type?: "collaborator" | "representative";
}

const mensagemDe = async (response: Response, padrao: string) => {
  const corpo = await response.json().catch(() => ({}));
  // a validação da api devolve uma lista
  const { message } = corpo as { message?: string | string[] };
  return (Array.isArray(message) ? message.join(". ") : message) ?? padrao;
};

/**
 * ⚠️ **Sem Authorization** — é público, e só responde a quem tem o token. O
 * erro leva o `status`: 404 é convite que não existe mais (reenviado).
 */
export async function buscarConvitePorToken(
  token: string,
): Promise<ConvitePorToken> {
  const response = await fetchWrapper(
    `${convitesColaborador}/por-token/${encodeURIComponent(token)}`,
    { method: "GET" },
  );
  if (response.status === 200) {
    const convite = (await response.json()) as Omit<ConvitePorToken, "funcao">;
    // as telas do link mostram `funcao`: a frase com todas (066/09a: só a lista)
    return { ...convite, funcao: emFrase(convite.funcoes) };
  }
  throw Object.assign(
    new Error(await mensagemDe(response, "Convite não encontrado.")),
    { status: response.status },
  );
}

/**
 * Aceita o convite com a conta LOGADA (card 04), com o nome e o telefone que a
 * pessoa informou como colaboradora (tickets/074 03).
 *
 * ⚠️ O token do convite vai no CORPO, e não como Bearer: ele não autentica
 * nada — quem autentica é o login.
 */
export async function aceitarConvite(
  token: string,
  tokenDeLogin: string,
  dados: DadosDoColaborador,
): Promise<void> {
  const response = await fetchWrapper(`${convitesColaborador}/aceitar`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenDeLogin}`,
    },
    body: JSON.stringify({ token, dados }),
  });
  if (response.status === 201 || response.status === 200) return;
  throw new Error(await mensagemDe(response, "Não foi possível aceitar o convite."));
}

/**
 * Cadastro pelo convite (card 05): cria a conta E aceita o convite — e já
 * devolve a sessão de login.
 *
 * ⚠️ Sem Authorization (ainda não há conta). O refresh volta em cookie
 * httpOnly — o `fetchWrapper` sempre manda `credentials: "include"`.
 */
export async function cadastrarPeloConvite(
  token: string,
  dados: UserRegister,
): Promise<{ access_token: string }> {
  const response = await fetchWrapper(`${convitesColaborador}/cadastrar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...dados,
      gender: parseInt(dados.gender as unknown as string),
      token,
    }),
  });
  if (response.status === 201) return await response.json();
  throw new Error(
    await mensagemDe(response, "Não foi possível concluir o cadastro."),
  );
}

// ── Gestão dos convites pelo admin do cursinho (card 06) ─────────────────

/** Um convite como o modal de convites mostra. */
export interface ConviteDoCursinho {
  id: string;
  email: string;
  /** tickets/066 07b: todas, em ordem de nome. */
  funcoes: { id: string; nome: string }[];
  convidadoPor: string;
  situacao: SituacaoDoConvite;
  expiraEm: string;
  createdAt: string;
}

const autenticado = (tokenDeLogin: string, corpo?: unknown): RequestInit => ({
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${tokenDeLogin}`,
  },
  ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
});

const ok = async <T>(response: Response, padrao: string): Promise<T> => {
  if (response.status >= 200 && response.status < 300) {
    return (await response.json().catch(() => undefined)) as T;
  }
  throw new Error(await mensagemDe(response, padrao));
};

export async function listarConvites(
  tokenDeLogin: string,
): Promise<ConviteDoCursinho[]> {
  const response = await fetchWrapper(convitesColaborador, {
    method: "GET",
    ...autenticado(tokenDeLogin),
  });
  return ok(response, "Erro ao buscar os convites.");
}

/** As funções do convite. */
export const funcoesDoConvite = (c: ConviteDoCursinho) => c.funcoes;

/** ⚠️ A recusa (já há convite, já é colaborador, outro cursinho) traz o motivo. */
export async function criarConvite(
  tokenDeLogin: string,
  email: string,
  roleIds: string[],
): Promise<ConviteDoCursinho> {
  const response = await fetchWrapper(convitesColaborador, {
    method: "POST",
    ...autenticado(tokenDeLogin, { email, roleIds }),
  });
  return ok(response, "Não foi possível enviar o convite.");
}

/** ⚠️ Gera link novo — o anterior deixa de valer. */
export async function reenviarConvite(
  tokenDeLogin: string,
  id: string,
): Promise<ConviteDoCursinho> {
  const response = await fetchWrapper(`${convitesColaborador}/${id}/reenviar`, {
    method: "POST",
    ...autenticado(tokenDeLogin),
  });
  return ok(response, "Não foi possível reenviar o convite.");
}

export async function trocarFuncaoDoConvite(
  tokenDeLogin: string,
  id: string,
  roleIds: string[],
): Promise<ConviteDoCursinho> {
  const response = await fetchWrapper(`${convitesColaborador}/${id}`, {
    method: "PATCH",
    ...autenticado(tokenDeLogin, { roleIds }),
  });
  return ok(response, "Não foi possível trocar a função do convite.");
}

export async function cancelarConvite(
  tokenDeLogin: string,
  id: string,
): Promise<void> {
  const response = await fetchWrapper(`${convitesColaborador}/${id}`, {
    method: "DELETE",
    ...autenticado(tokenDeLogin),
  });
  await ok(response, "Não foi possível cancelar o convite.");
}
