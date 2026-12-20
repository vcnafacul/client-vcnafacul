import { describe, expect, it } from "vitest";
import { conflitoEntreFaixas, descreverFaixa } from "./faixaNumerica";

const f = (
  min: number | null,
  max: number | null,
  extra: { includeMin?: boolean; includeMax?: boolean } = {},
) => ({ min, max, points: 1, ...extra });

describe("conflitoEntreFaixas (tickets/064, card 02)", () => {
  it("encostadas incluindo o limite nas duas: diz qual valor", () => {
    expect(conflitoEntreFaixas([f(0, 1000), f(1000, 2000)])).toBe(
      "As faixas 0–1000 e 1000–2000 incluem o mesmo valor (1000). Desmarque “entra na faixa” em uma delas.",
    );
  });

  it("encostadas com o limite em só uma, ou em nenhuma: sem conflito", () => {
    expect(conflitoEntreFaixas([f(0, 1000, { includeMax: false }), f(1000, 2000)])).toBeNull();
    expect(conflitoEntreFaixas([f(0, 1000), f(1000, 2000, { includeMin: false })])).toBeNull();
    expect(
      conflitoEntreFaixas([f(0, 1000, { includeMax: false }), f(1000, 2000, { includeMin: false })]),
    ).toBeNull();
  });

  it("sobrepostas: conflito, em qualquer ordem", () => {
    expect(conflitoEntreFaixas([f(500, 2000), f(0, 1000)])).toBe(
      "As faixas 0–1000 e 500–2000 se sobrepõem.",
    );
  });

  it("com intervalo entre elas ou infinito nas pontas: sem conflito", () => {
    expect(conflitoEntreFaixas([f(null, 1000), f(1001, null)])).toBeNull();
  });
});

describe("descreverFaixa", () => {
  it("mostra o que fica de fora", () => {
    expect(descreverFaixa(f(0, 1000))).toBe("0 a 1000");
    expect(descreverFaixa(f(0, 1000, { includeMax: false }))).toBe("0 a 1000 (sem o 1000)");
    expect(descreverFaixa(f(0, 1000, { includeMin: false, includeMax: false }))).toBe(
      "0 a 1000 (sem o 0 e o 1000)",
    );
    expect(descreverFaixa(f(1000, null, { includeMin: false }))).toBe("1000 a ∞ (sem o 1000)");
  });
});
