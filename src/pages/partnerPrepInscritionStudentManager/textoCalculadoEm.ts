import { formatDateTime } from "@/utils/date";

/**
 * Quando o ranking foi calculado. O ranking é uma foto: só muda quando alguém
 * clica em "Executar Ranking" de novo (tickets/062, card 04).
 */
export const textoCalculadoEm = (calculadoEm?: string | null) =>
  calculadoEm ? `Ranking calculado em ${formatDateTime(calculadoEm)}` : "";
