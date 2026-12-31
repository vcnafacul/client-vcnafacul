import { describe, expect, it } from "vitest";
import * as yup from "yup";

const erroDe = (schema: yup.Schema, valor: unknown) =>
  schema.validate(valor).then(
    () => null,
    (e: yup.ValidationError) => e.message,
  );

describe("mensagens padrão do yup (tickets/088)", () => {
  it("email inválido", async () => {
    expect(await erroDe(yup.string().email(), "teste@")).toBe(
      "Por favor, insira um email válido",
    );
  });

  it("obrigatório sem mensagem própria", async () => {
    expect(await erroDe(yup.string().required(), "")).toBe("Campo obrigatório");
  });

  it("número: vazio, fora da faixa e quebrado", async () => {
    const percentual = yup.number().min(0).max(100).integer();
    // O input numérico vazio chega como "".
    expect(await erroDe(percentual, "")).toBe("Informe um número");
    expect(await erroDe(percentual, 101)).toBe("Deve ser no máximo 100");
    expect(await erroDe(percentual, -1)).toBe("Deve ser no mínimo 0");
    expect(await erroDe(percentual, 1.5)).toBe("Informe um número inteiro");
  });

  it("data inválida", async () => {
    expect(await erroDe(yup.date(), "abc")).toBe("Informe uma data válida");
  });

  it("⚠️ a mensagem escrita no formulário continua valendo", async () => {
    expect(await erroDe(yup.string().email("Email inválido"), "teste@")).toBe(
      "Email inválido",
    );
  });

  it("⚠️ nenhuma mensagem padrão sobra em inglês", () => {
    const emIngles = Object.entries(yup.defaultLocale).flatMap(([tipo, regras]) =>
      Object.entries(regras as Record<string, unknown>)
        .filter(([, m]) => /\b(must|field|is a|cannot|value was)\b/.test(String(m)))
        .map(([regra]) => `${tipo}.${regra}`),
    );
    expect(emIngles).toEqual([]);
  });
});
