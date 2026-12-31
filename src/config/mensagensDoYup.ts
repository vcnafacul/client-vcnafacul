import { setLocale } from "yup";

/*
  tickets/088: regra do yup sem mensagem própria mostrava o texto padrão da
  biblioteca, em inglês ("email must be a valid email").

  ⚠️ O yup lê a mensagem ao criar a regra: importar antes de qualquer schema
  (primeira linha do main.tsx e do vitest.setup.ts).
*/
const TIPO_INVALIDO: Record<string, string> = {
  number: "Informe um número",
  date: "Informe uma data válida",
};

setLocale({
  mixed: {
    default: "Valor inválido",
    required: "Campo obrigatório",
    defined: "Campo obrigatório",
    notNull: "Campo obrigatório",
    oneOf: "Selecione uma opção válida",
    notOneOf: "Valor não permitido",
    notType: ({ type }: { type?: string }) =>
      TIPO_INVALIDO[type ?? ""] ?? "Valor inválido",
  },
  string: {
    length: "Deve ter ${length} caracteres",
    min: "Deve ter no mínimo ${min} caracteres",
    max: "Deve ter no máximo ${max} caracteres",
    matches: "Formato inválido",
    email: "Por favor, insira um email válido",
    url: "Informe um link válido",
    uuid: "Valor inválido",
    datetime: "Informe uma data válida",
    datetime_offset: "Informe uma data válida",
    datetime_precision: "Informe uma data válida",
    trim: "Não use espaços no começo ou no fim",
    lowercase: "Use apenas letras minúsculas",
    uppercase: "Use apenas letras maiúsculas",
  },
  number: {
    min: "Deve ser no mínimo ${min}",
    max: "Deve ser no máximo ${max}",
    lessThan: "Deve ser menor que ${less}",
    moreThan: "Deve ser maior que ${more}",
    positive: "Deve ser maior que zero",
    negative: "Deve ser menor que zero",
    integer: "Informe um número inteiro",
  },
  date: {
    min: "Informe uma data a partir de ${min}",
    max: "Informe uma data até ${max}",
  },
  boolean: { isValue: "Valor inválido" },
  object: { noUnknown: "Valor inválido", exact: "Valor inválido" },
  array: {
    length: "Selecione ${length} itens",
    min: "Selecione no mínimo ${min}",
    max: "Selecione no máximo ${max}",
  },
  tuple: { notType: "Valor inválido" },
});
