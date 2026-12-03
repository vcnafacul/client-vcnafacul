import { NumberFormat } from "@/types/partnerPrepForm/questionForm";
import { SocioeconomicAnswer } from "./data";
import { formatarDecimal, formatarMoeda } from "./numeroFormatado";

/**
 * A resposta do formulário como texto para quem lê (tickets/065-04c): a renda
 * é guardada como número (`1234.56`) e aparece como `R$ 1.234,56`. O formato
 * vem gravado junto da resposta; resposta antiga, sem formato, sai como antes.
 */
export function formatarResposta(
  answer: SocioeconomicAnswer["answer"] | null | undefined,
  format?: NumberFormat,
): string {
  if (typeof answer === "number") {
    if (format === NumberFormat.Currency) return formatarMoeda(answer);
    if (format === NumberFormat.Decimal) return formatarDecimal(answer);
    return answer.toString();
  }
  if (typeof answer === "string") return answer;
  if (typeof answer === "boolean") return answer ? "Sim" : "Não";
  if (Array.isArray(answer)) return answer.join(", ");
  return "";
}
