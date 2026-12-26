import { getAllRoles } from "@/services/roles/getAll";
import { partnerPrepCourse } from "@/services/urls";
import type { PerfilResumo } from "@/lib/perfis";
import type {
  PartnerPrepCourse,
  Representative,
  RepresentativeInvite,
} from "@/types/partnerPrepCourse/partnerPrepCourse";
import fetchWrapper from "@/utils/fetchWrapper";

/** Um perfil que a administração pode dar ao representante (tickets/075). */
export interface RepresentativeRole extends PerfilResumo {
  gerenciarPermissoesCursinho: boolean;
}

export type ConflictCode =
  | "COLLABORATOR_OF_THIS_PREP_COURSE"
  | "ACTIVE_IN_ANOTHER_PREP_COURSE"
  | "REPRESENTS_ANOTHER_PREP_COURSE";

/** Recusa que vira popup, e não toast: traz o que o admin precisa saber. */
export class RepresentativeConflict extends Error {
  constructor(
    message: string,
    readonly code: ConflictCode,
    readonly data: {
      /** O outro cursinho. */
      prepCourseName?: string;
      /** A pessoa que já é colaboradora daqui. */
      userId?: string;
      name?: string | null;
      active?: boolean;
      roles?: PerfilResumo[];
    },
  ) {
    super(message);
  }
}

const CODES: string[] = [
  "COLLABORATOR_OF_THIS_PREP_COURSE",
  "ACTIVE_IN_ANOTHER_PREP_COURSE",
  "REPRESENTS_ANOTHER_PREP_COURSE",
];

async function send<T>(
  token: string,
  caminho: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  padrao: string,
  corpo?: unknown,
): Promise<T> {
  const response = await fetchWrapper(`${partnerPrepCourse}${caminho}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });
  const r = await response.json().catch(() => undefined);
  if (response.status >= 200 && response.status < 300) return r as T;
  const { message, code, ...data } = r ?? {};
  // a validação da api devolve uma lista
  const texto = (Array.isArray(message) ? message.join(". ") : message) ?? padrao;
  if (CODES.includes(code)) throw new RepresentativeConflict(texto, code, data);
  throw new Error(texto);
}

/** O cursinho nasce sem representante, com o convite em aberto. */
export const createPrepCourse = (
  token: string,
  corpo: { geoId: string; representativeEmail: string; roleIds: string[] },
) =>
  send<PartnerPrepCourse>(
    token,
    "",
    "POST",
    "Erro ao criar o cursinho parceiro.",
    corpo,
  );

/**
 * Os perfis que o representante pode receber: os base da plataforma e as
 * funções do cursinho. Sem `prepCourseId`, o cursinho ainda não existe: só base.
 */
export async function getRepresentativeRoles(
  token: string,
  prepCourseId?: string,
): Promise<RepresentativeRole[]> {
  if (prepCourseId) {
    return await send(
      token,
      `/${prepCourseId}/representative-roles`,
      "GET",
      "Erro ao buscar os perfis.",
    );
  }
  return (await getAllRoles(token)).filter((r) => r.base) as RepresentativeRole[];
}

export const inviteRepresentative = (
  token: string,
  prepCourseId: string,
  corpo: {
    email: string;
    roleIds: string[];
    previousRepresentativeRoleIds?: string[];
  },
) =>
  send<RepresentativeInvite>(
    token,
    `/${prepCourseId}/representative-invite`,
    "POST",
    "Não foi possível enviar o convite.",
    corpo,
  );

/** ⚠️ Gera link novo: o anterior deixa de valer. */
export const resendRepresentativeInvite = (token: string, prepCourseId: string) =>
  send<RepresentativeInvite>(
    token,
    `/${prepCourseId}/representative-invite/resend`,
    "POST",
    "Não foi possível reenviar o convite.",
  );

export const cancelRepresentativeInvite = (token: string, prepCourseId: string) =>
  send<void>(
    token,
    `/${prepCourseId}/representative-invite`,
    "DELETE",
    "Não foi possível cancelar o convite.",
  );

/** Quem já é colaborador deste cursinho vira representante na hora. */
export const promoteRepresentative = (
  token: string,
  prepCourseId: string,
  corpo: {
    representative: string;
    roleIds: string[];
    previousRepresentativeRoleIds?: string[];
  },
) =>
  send<Representative>(
    token,
    `/representative/${prepCourseId}`,
    "PUT",
    "Não foi possível trocar o representante.",
    corpo,
  );
