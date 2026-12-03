import { NumberFormat } from "@/types/partnerPrepForm/questionForm";

/*
  Digitação da pergunta de número conforme o formato (tickets/065-04b).
  O que vai para a resposta é sempre número; a máscara é só da tela.
*/

/** `1234.56` → `R$ 1.234,56` (com espaço comum, para o texto do campo). */
export function formatarMoeda(valor: number): string {
  const [inteiro, centavos] = valor.toFixed(2).split(".");
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${centavos}`;
}

/** `7.5` → `7,5` */
export function formatarDecimal(valor: number): string {
  return String(valor).replace(".", ",");
}

/** Até R$ 999.999.999,99: mais que isso é dedo preso no teclado. */
const MAXIMO_DE_DIGITOS = 11;

/**
 * Moeda, digitada da direita para a esquerda como em app de banco: cada
 * dígito entra nos centavos (`1`, `2`, `3` → R$ 0,01 → R$ 0,12 → R$ 1,23).
 * Devolve `""` quando o campo fica vazio; `anterior` é o valor antes da
 * tecla, para apagar um `R$ 0,00` (sem isso o zero nunca sairia do campo).
 */
export function moedaDigitada(texto: string, anterior: number | ""): number | "" {
  const digitos = texto.replace(/\D/g, "").slice(0, MAXIMO_DE_DIGITOS);
  if (digitos === "") return "";
  const valor = Number(digitos) / 100;
  const apagando =
    anterior !== "" && texto.length < formatarMoeda(anterior).length;
  if (valor === 0 && anterior === 0 && apagando) return "";
  return valor;
}

/**
 * Decimal: vírgula (ou ponto, que vira vírgula) e até 2 casas. Devolve o
 * texto aceito para o campo, ou `null` se a tecla deve ser ignorada.
 */
export function decimalDigitado(texto: string): string | null {
  const comVirgula = texto.replace(".", ",");
  return /^\d{0,9}(,\d{0,2})?$/.test(comVirgula) ? comVirgula : null;
}

/** `"7,5"` → `7.5`; `""` e `","` → `""` (sem resposta). */
export function decimalParaNumero(texto: string): number | "" {
  if (!/\d/.test(texto)) return "";
  return Number(texto.replace(",", "."));
}

/**
 * Renda abaixo disso costuma ser engano: "2" querendo dizer 2 salários
 * mínimos. Só avisa; `R$ 0,00` é resposta válida (família sem renda).
 */
export const MOEDA_VALOR_SUSPEITO = 100;

export function avisoDaMoeda(
  format: NumberFormat | undefined,
  valor: unknown,
): string | null {
  if (format !== NumberFormat.Currency || typeof valor !== "number") return null;
  if (valor <= 0 || valor >= MOEDA_VALOR_SUSPEITO) return null;
  return `Confira o valor: você informou ${formatarMoeda(valor)}. A resposta é em reais.`;
}
