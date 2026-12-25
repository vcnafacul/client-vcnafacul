import { phoneMask } from "@/utils/phoneMask";
import * as yup from "yup";

/** Nome e telefone próprios do colaborador (tickets/074), como a api recebe. */
export interface DadosDoColaborador {
  firstName: string;
  lastName: string;
  useSocialName: boolean;
  /** Só quando `useSocialName`. */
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

/** ⚠️ As mesmas regras do `CollaboratorPersonalDataDtoInput` da api. */
export const schemaDosDados = yup.object({
  firstName: texto("Informe seu nome."),
  lastName: texto("Informe seu sobrenome."),
  useSocialName: yup.boolean().default(false).required(),
  socialName: yup
    .string()
    .trim()
    .default("")
    .when("useSocialName", {
      is: true,
      then: () => texto("Informe seu nome social."),
    }),
  phone: yup
    .string()
    .default("")
    .required("Informe seu telefone.")
    .test("telefone", "Informe o telefone com DDD (10 ou 11 dígitos).", (v) =>
      /^[1-9]{2}\d{8,9}$/.test(soDigitos(v)),
    ),
});

export type ValoresDosDados = yup.InferType<typeof schemaDosDados>;

const soDigitos = (valor?: string) => (valor ?? "").replace(/\D/g, "");

/**
 * A máscara de sempre, sem o +55 de quem cola o número ou usa o preenchimento
 * automático — ela cortaria o fim do número, e não o código do país.
 */
export function mascaraDoTelefone(valor: string): string {
  const digitos = soDigitos(valor);
  return phoneMask(
    digitos.length > 11 && digitos.startsWith("55")
      ? digitos.slice(2)
      : digitos,
  );
}

export function paraEnvio(valores: ValoresDosDados): DadosDoColaborador {
  const { firstName, lastName, useSocialName, socialName, phone } = valores;
  return {
    firstName,
    lastName,
    useSocialName,
    ...(useSocialName && { socialName }),
    phone: soDigitos(phone),
  };
}
