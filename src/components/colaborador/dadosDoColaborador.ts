import { phoneMask } from "@/utils/phoneMask";
import * as yup from "yup";

/** Nome e telefone próprios do colaborador (tickets/074), como a api recebe. */
export interface DadosDoColaborador {
  firstName: string;
  lastName: string;
  useSocialName: boolean;
  /** No aceite, só quando `useSocialName`; na edição, sempre que houver. */
  socialName?: string;
  /** Só dígitos, com DDD. */
  phone: string;
}

/** O maior texto que a coluna guarda. */
const MAXIMO = 255;

const texto = (vazio: string) =>
  yup
    .string()
    .trim()
    .default("")
    .required(vazio)
    .max(MAXIMO, `Use até ${MAXIMO} caracteres.`);

export const nome = texto("Informe seu nome.");
export const sobrenome = texto("Informe seu sobrenome.");
export const telefone = yup
  .string()
  .default("")
  .required("Informe seu telefone.")
  .test("telefone", "Informe o telefone com DDD (10 ou 11 dígitos).", (v) =>
    /^[1-9]{2}\d{8,9}$/.test(soDigitos(v)),
  );

/** ⚠️ As mesmas regras do `CollaboratorPersonalDataDtoInput` da api. */
export const schemaDosDados = yup.object({
  firstName: nome,
  lastName: sobrenome,
  useSocialName: yup.boolean().default(false).required(),
  socialName: yup
    .string()
    .trim()
    .default("")
    .when("useSocialName", {
      is: true,
      then: () => texto("Informe seu nome social."),
    }),
  phone: telefone,
});

export type ValoresDosDados = yup.InferType<typeof schemaDosDados>;

export const soDigitos = (valor?: string) => (valor ?? "").replace(/\D/g, "");

/**
 * A máscara de sempre, sem o 55 do código do país — ela cortaria o fim do
 * número, e não ele.
 *
 * ⚠️ 55 também é DDD (Santa Maria/RS). Com 12 dígitos, `55 9…` pode ser o
 * celular de lá com um dígito a mais ou o código do país antes de um DDD 9X:
 * não adivinha. Fica sem máscara, o schema recusa, e o 13º dígito desfaz a
 * dúvida. O "+" só chega aqui ao colar: a máscara o tira do campo.
 */
export function mascaraDoTelefone(valor: string): string {
  const digitos = soDigitos(valor);
  if (digitos.length < 12 || !digitos.startsWith("55")) return phoneMask(digitos);

  const ambiguo =
    digitos.length === 12 && digitos[2] === "9" && !valor.trim().startsWith("+");
  return ambiguo ? digitos : phoneMask(digitos.slice(2));
}

/**
 * ⚠️ Na edição o nome social guardado vai mesmo sem uso: a api grava `null`
 * quando ele falta, e a pessoa o perderia ao corrigir só o telefone.
 */
export function paraEnvio(
  valores: ValoresDosDados,
  edicao = false,
): DadosDoColaborador {
  const { firstName, lastName, useSocialName, socialName, phone } = valores;
  return {
    firstName,
    lastName,
    useSocialName,
    ...((useSocialName || (edicao && socialName)) && { socialName }),
    phone: soDigitos(phone),
  };
}
