import { describe, expect, it } from "vitest";
import { NumberFormat } from "@/types/partnerPrepForm/questionForm";
import { rotuloDoTipoNumero } from "./formatoDoNumero";

describe("rotuloDoTipoNumero (065-04b)", () => {
  it("pergunta sem formato ou inteira continua 'Número'", () => {
    expect(rotuloDoTipoNumero()).toBe("Número");
    expect(rotuloDoTipoNumero(NumberFormat.Integer)).toBe("Número");
  });

  it("decimal e moeda aparecem no tipo", () => {
    expect(rotuloDoTipoNumero(NumberFormat.Decimal)).toBe("Número decimal");
    expect(rotuloDoTipoNumero(NumberFormat.Currency)).toBe("Moeda (R$)");
  });
});
