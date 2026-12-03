import { describe, expect, it } from "vitest";
import { NumberFormat } from "@/types/partnerPrepForm/questionForm";
import {
  avisoDaMoeda,
  decimalDigitado,
  decimalParaNumero,
  formatarDecimal,
  formatarMoeda,
  moedaDigitada,
} from "./numeroFormatado";

describe("numeroFormatado (065-04b)", () => {
  it("formatarMoeda: milhar com ponto e centavos com vírgula", () => {
    expect(formatarMoeda(0)).toBe("R$ 0,00");
    expect(formatarMoeda(1234.56)).toBe("R$ 1.234,56");
    expect(formatarMoeda(1000000)).toBe("R$ 1.000.000,00");
    expect(formatarMoeda(0.07)).toBe("R$ 0,07");
  });

  it("moedaDigitada: cada dígito entra pelos centavos", () => {
    let valor: number | "" = "";
    for (const tecla of "123456") {
      valor = moedaDigitada(`${valor === "" ? "" : formatarMoeda(valor)}${tecla}`, valor);
    }
    expect(valor).toBe(1234.56);
    expect(formatarMoeda(valor as number)).toBe("R$ 1.234,56");
  });

  it("moedaDigitada: zero é resposta válida, e dá para apagar", () => {
    expect(moedaDigitada("0", "")).toBe(0);
    // apagando de R$ 0,05: primeiro zera, depois esvazia
    expect(moedaDigitada("R$ 0,0", 0.05)).toBe(0);
    expect(moedaDigitada("R$ 0,0", 0)).toBe("");
    // digitar mais um zero em R$ 0,00 continua zero
    expect(moedaDigitada("R$ 0,000", 0)).toBe(0);
    expect(moedaDigitada("", 12)).toBe("");
  });

  it("moedaDigitada: ignora letras e o que passa de 11 dígitos", () => {
    expect(moedaDigitada("R$ 1a2", "")).toBe(0.12);
    expect(moedaDigitada("123456789012345", "")).toBe(123456789.01);
  });

  it("decimalDigitado: vírgula, ponto vira vírgula, até 2 casas", () => {
    expect(decimalDigitado("7")).toBe("7");
    expect(decimalDigitado("7,")).toBe("7,");
    expect(decimalDigitado("7.5")).toBe("7,5");
    expect(decimalDigitado("7,55")).toBe("7,55");
    expect(decimalDigitado("")).toBe("");
    expect(decimalDigitado("7,555")).toBeNull();
    expect(decimalDigitado("-7")).toBeNull();
    expect(decimalDigitado("7,5,1")).toBeNull();
    expect(decimalDigitado("abc")).toBeNull();
  });

  it("decimalParaNumero e formatarDecimal", () => {
    expect(decimalParaNumero("7,5")).toBe(7.5);
    expect(decimalParaNumero("7,")).toBe(7);
    expect(decimalParaNumero(",5")).toBe(0.5);
    expect(decimalParaNumero("0")).toBe(0);
    expect(decimalParaNumero("")).toBe("");
    expect(decimalParaNumero(",")).toBe("");
    expect(formatarDecimal(7.5)).toBe("7,5");
    expect(formatarDecimal(3)).toBe("3");
  });

  it("avisoDaMoeda: só em moeda, entre zero e R$ 100", () => {
    expect(avisoDaMoeda(NumberFormat.Currency, 2)).toContain("R$ 2,00");
    expect(avisoDaMoeda(NumberFormat.Currency, 99.99)).not.toBeNull();
    expect(avisoDaMoeda(NumberFormat.Currency, 0)).toBeNull();
    expect(avisoDaMoeda(NumberFormat.Currency, 100)).toBeNull();
    expect(avisoDaMoeda(NumberFormat.Currency, "")).toBeNull();
    expect(avisoDaMoeda(NumberFormat.Decimal, 2)).toBeNull();
    expect(avisoDaMoeda(undefined, 2)).toBeNull();
  });
});
