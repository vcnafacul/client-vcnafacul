import { describe, expect, it } from "vitest";
import { mascaraDoTelefone, schemaDosDados } from "./dadosDoColaborador";

/** Como no campo: cada tecla entra no fim do que a máscara deixou. */
const digitarTecla = (texto: string) =>
  [...texto].reduce((campo, tecla) => mascaraDoTelefone(campo + tecla), "");

describe("mascaraDoTelefone (074/03)", () => {
  it.each([
    ["celular", "11988880000", "(11) 98888-0000"],
    ["fixo", "1132220000", "(11) 3222-0000"],
    ["dígito a mais é ignorado", "119888800007", "(11) 98888-0000"],
    ["código do país", "5511988880000", "(11) 98888-0000"],
    ["código do país com fixo", "551132220000", "(11) 3222-0000"],
    ["DDD 55", "55999123456", "(55) 99912-3456"],
    ["⚠️ código do país com DDD 9X", "5591988880000", "(91) 98888-0000"],
  ])("digitando: %s", (_nome, teclas, esperado) => {
    expect(digitarTecla(teclas)).toBe(esperado);
  });

  it.each([
    ["celular do DDD 55 com um dígito a mais", "559991234567"],
    ["código do país com fixo de DDD 9X", "559132220000"],
  ])("⚠️ na dúvida não troca o número, e o schema recusa: %s", (_nome, teclas) => {
    const campo = digitarTecla(teclas);
    expect(campo).toBe(teclas);
    expect(
      schemaDosDados.isValidSync({ firstName: "A", lastName: "B", phone: campo }),
    ).toBe(false);
    // um Backspace volta ao número de antes, com máscara
    expect(mascaraDoTelefone(campo.slice(0, -1))).toBe(
      digitarTecla(teclas.slice(0, -1)),
    );
  });

  it.each([
    ["+55 11 98888-0000", "(11) 98888-0000"],
    ["+55 91 3222-0000", "(91) 3222-0000"],
    ["+55 (55) 99912-3456", "(55) 99912-3456"],
    ["5591988880000", "(91) 98888-0000"],
    ["(55) 99912-3456", "(55) 99912-3456"],
  ])("colando %s", (colado, esperado) => {
    expect(mascaraDoTelefone(colado)).toBe(esperado);
  });

  it.each(["(11) 98888-0000", "(11) 3222-0000", "(55) 99912-3456", "559991234567"])(
    "⚠️ Backspace apaga %s até o fim, sem travar",
    (cheio) => {
      let campo = cheio;
      while (campo) {
        const depois = mascaraDoTelefone(campo.slice(0, -1));
        // em dígitos: a máscara pode acrescentar pontuação
        const digitos = (v: string) => v.replace(/\D/g, "").length;
        expect(
          digitos(depois) < digitos(campo) || depois.length < campo.length,
        ).toBe(true);
        campo = depois;
      }
    },
  );
});
