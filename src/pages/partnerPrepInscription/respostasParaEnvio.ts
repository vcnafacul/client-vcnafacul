import { SectionForm } from "@/types/partnerPrepForm/sectionForm";
import { SocioeconomicAnswer } from "./data";

/**
 * As respostas do formulário no formato que a api guarda. O formato da
 * pergunta de número vai junto da resposta: quem lê depois (gestor, planilha)
 * não tem a pergunta em mãos para saber que é moeda (tickets/065-04c).
 */
export function respostasParaEnvio(
  sections: SectionForm[],
  finalAnswers: Record<string, unknown>,
): SocioeconomicAnswer[] {
  const result: SocioeconomicAnswer[] = [];
  sections.forEach((section) => {
    section.questions.forEach((question) => {
      if (finalAnswers[question._id] !== undefined) {
        result.push({
          questionId: question._id,
          question: question.text,
          answer: finalAnswers[question._id] as
            | string
            | string[]
            | boolean
            | number,
          ...(question.format ? { format: question.format } : {}),
        });
      }
    });
  });
  return result;
}
