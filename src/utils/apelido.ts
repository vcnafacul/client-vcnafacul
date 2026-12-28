import * as yup from "yup";

/** Os limites da api (`NICKNAME_MIN` e `NICKNAME_MAX`, tickets/073 05a). */
export const APELIDO_MIN = 2;
export const APELIDO_MAX = 30;

/** O apelido da conta: escolhido pela pessoa, pode repetir. */
export const apelido = yup
  .string()
  .trim()
  .default("")
  .required("Informe seu apelido.")
  .min(APELIDO_MIN, `Use pelo menos ${APELIDO_MIN} caracteres.`)
  .max(APELIDO_MAX, `Use até ${APELIDO_MAX} caracteres.`);
