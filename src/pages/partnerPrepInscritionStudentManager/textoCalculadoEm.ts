import { formatarData } from "@/lib/datasBr";

/**
 * Quando o ranking foi calculado, no fuso de São Paulo. O ranking é uma foto:
 * só muda quando alguém clica em "Executar Ranking" de novo (tickets/062, card 04).
 */
export const textoCalculadoEm = (calculadoEm?: string | null) =>
  calculadoEm
    ? `Ranking calculado em ${formatarData(new Date(calculadoEm), "dd/MM/yyyy 'às' HH:mm")}`
    : "";
