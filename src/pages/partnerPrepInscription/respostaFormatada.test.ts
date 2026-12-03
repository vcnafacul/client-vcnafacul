import { describe, expect, it } from "vitest";
import { NumberFormat } from "@/types/partnerPrepForm/questionForm";
import { formatarResposta } from "./respostaFormatada";

describe("formatarResposta (065-04c)", () => {
  it("⚠️ moeda aparece com R$, milhar e centavos", () => {
    expect(formatarResposta(1234.56, NumberFormat.Currency)).toBe("R$ 1.234,56");
    expect(formatarResposta(0, NumberFormat.Currency)).toBe("R$ 0,00");
  });

  it("decimal aparece com vírgula; inteiro, como número", () => {
    expect(formatarResposta(7.5, NumberFormat.Decimal)).toBe("7,5");
    expect(formatarResposta(3, NumberFormat.Integer)).toBe("3");
  });

  it("resposta antiga, sem formato, sai como antes", () => {
    expect(formatarResposta(1234.56)).toBe("1234.56");
    expect(formatarResposta("1000")).toBe("1000");
    expect(formatarResposta(true)).toBe("Sim");
    expect(formatarResposta(false)).toBe("Não");
    expect(formatarResposta(["A", "B"])).toBe("A, B");
    expect(formatarResposta(undefined)).toBe("");
  });

  it("o formato só vale para número: texto com formato não muda", () => {
    expect(formatarResposta("1,5", NumberFormat.Currency)).toBe("1,5");
  });
});
