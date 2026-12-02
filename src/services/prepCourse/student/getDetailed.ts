import { registrationMonitoring } from "@/services/urls";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import fetchWrapper from "@/utils/fetchWrapper";

/**
 * Os detalhes de uma inscrição do próprio estudante — o "Ver detalhes" de
 * /acompanhamento (tickets/065-02).
 *
 * ⚠️ Rota da própria inscrição, e não o `:id/details`: aquele é do gestor
 * (exige `visualizarEstudantes`) e respondia 403 ao estudante. Esta só devolve
 * o que o modal mostra a ele: sem documentos, logs nem dados de convocação.
 */
export async function getDetailed(
  studentId: string,
  token: string
): Promise<XLSXStudentCourseFull> {
  const response = await fetchWrapper(`${registrationMonitoring}/${studentId}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  const res = await response.json();
  if (response.status !== 200) {
    throw new Error(
      "Não foi possível abrir os detalhes desta inscrição. Tente de novo em instantes.",
    );
  }
  return {
    ...res,
    socioeconomic: JSON.parse(res.socioeconomic),
    data_convocacao: null,
    data_limite_convocacao: null,
  };
}
