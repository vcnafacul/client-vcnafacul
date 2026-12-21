import { studentCourse } from "@/services/urls";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import fetchWrapper from "@/utils/fetchWrapper";
import { converterDetalhes } from "./getStudentDetails";

/** Só vai o que mudou; a justificativa é obrigatória (tickets/068 04). */
export interface CorrecaoCadastral {
  firstName?: string;
  lastName?: string;
  /** AAAA-MM-DD */
  birthday?: string;
  socialName?: string;
  useSocialName?: boolean;
  cpf?: string;
  legalGuardian?: {
    fullName?: string;
    cpf?: string;
    phone?: string;
    family_relationship?: string;
  };
  justificativa: string;
}

/** Corrige os dados cadastrais e devolve os detalhes atualizados. */
export async function corrigirDadosCadastrais(
  studentId: string,
  correcao: CorrecaoCadastral,
  token: string,
): Promise<XLSXStudentCourseFull> {
  const response = await fetchWrapper(
    `${studentCourse}/${studentId}/dados-cadastrais`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(correcao),
    },
  );
  const res = await response.json();
  if (response.status !== 200) {
    const mensagem = Array.isArray(res?.message)
      ? res.message.join(" ")
      : res?.message;
    throw new Error(
      mensagem || "Não foi possível salvar a correção. Tente de novo.",
    );
  }
  return converterDetalhes(res);
}
