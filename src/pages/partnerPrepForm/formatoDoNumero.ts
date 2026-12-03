import { NumberFormat } from "@/types/partnerPrepForm/questionForm";

/*
  Formato da pergunta de número (tickets/065-04b): o que o cursinho escolhe
  ao criar a pergunta. Pergunta sem formato vale como inteiro.
*/
export const FORMATOS_DE_NUMERO: {
  value: NumberFormat;
  label: string;
  exemplo: string;
}[] = [
  { value: NumberFormat.Integer, label: "Inteiro", exemplo: "3" },
  { value: NumberFormat.Decimal, label: "Decimal", exemplo: "7,5" },
  { value: NumberFormat.Currency, label: "Moeda", exemplo: "R$ 1.234,56" },
];

/** O texto do tipo na lista de perguntas: "Número", "Número decimal", "Moeda (R$)". */
export function rotuloDoTipoNumero(format?: NumberFormat): string {
  if (format === NumberFormat.Currency) return "Moeda (R$)";
  if (format === NumberFormat.Decimal) return "Número decimal";
  return "Número";
}
