import { studentCourse } from "@/services/urls";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import fetchWrapper from "@/utils/fetchWrapper";

/**
 * Detalhes de um estudante para o cursinho (tickets/068 05): a rota do gestor
 * (`:id/details`, Visualizar Estudantes + escopo do cursinho). Traz os logs e
 * as correções cadastrais; o CPF já vem mascarado conforme a permissão.
 */
export function converterDetalhes(res: Record<string, unknown>) {
  return {
    ...res,
    socioeconomic: JSON.parse((res.socioeconomic as string) || "[]"),
    data_convocacao: null,
    data_limite_convocacao: null,
  } as unknown as XLSXStudentCourseFull;
}

export async function getStudentDetails(
  studentId: string,
  token: string,
): Promise<XLSXStudentCourseFull> {
  const response = await fetchWrapper(`${studentCourse}/${studentId}/details`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  const res = await response.json();
  if (response.status !== 200) {
    throw new Error(
      "Não foi possível abrir as informações deste estudante. Tente de novo em instantes.",
    );
  }
  return converterDetalhes(res);
}
