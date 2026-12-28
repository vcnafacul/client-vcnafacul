import * as yup from "yup";

/** Os limites da api (`NICKNAME_MIN` e `NICKNAME_MAX`, tickets/073 05a). */
export const APELIDO_MIN = 2;
export const APELIDO_MAX = 30;

/** Conta como a api: um emoji é um caractere (no `length` do JS são dois). */
const caracteres = (texto: string) =>
  [...texto.replace(/[\uFE0E\uFE0F]/g, "")].length;

/** O apelido da conta: escolhido pela pessoa, pode repetir. */
export const apelido = yup
  .string()
  .trim()
  .default("")
  .required("Informe seu apelido.")
  .test(
    "min",
    `Use pelo menos ${APELIDO_MIN} caracteres.`,
    // vazio já tem o erro do required
    (v) => !v || caracteres(v) >= APELIDO_MIN,
  )
  .max(APELIDO_MAX, `Use até ${APELIDO_MAX} caracteres.`);
