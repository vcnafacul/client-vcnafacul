import { describe, expect, it } from "vitest";
import { anoDoPeriodo, ehEncerrado, nomeComAno } from "./rotuloDoPeriodo";

describe("rótulo do período no comparativo (tickets/070)", () => {
  it("dois Extensivo de anos diferentes ficam distintos", () => {
    expect(nomeComAno("Extensivo", "2025-02-03", "2025-12-12")).toBe("Extensivo 2025");
    expect(nomeComAno("Extensivo", "2026-02-02", "2026-12-11")).toBe("Extensivo 2026");
  });

  it("período que atravessa a virada do ano mostra os dois", () => {
    expect(anoDoPeriodo("Intensivo", "2025-08-01", "2026-03-31")).toBe("2025–26");
  });

  it("nome que já tem o ano não repete", () => {
    expect(anoDoPeriodo("Extensivo 2025", "2025-02-03", "2025-12-12")).toBeNull();
    expect(nomeComAno("Extensivo 2025", "2025-02-03", "2025-12-12")).toBe("Extensivo 2025");
    // o nome traz só o ano do fim
    expect(anoDoPeriodo("Intensivo 2026", "2025-08-01", "2026-03-31")).toBeNull();
  });

  describe("ehEncerrado (barra mais clara)", () => {
    const hoje = "2026-10-18";
    const p = (inicio: string, fim: string, emAndamento: boolean) => ({ inicio, fim, emAndamento });

    it("passou do fim e não está em andamento: encerrado", () => {
      expect(ehEncerrado(p("2025-02-01", "2025-12-10", false), hoje)).toBe(true);
    });
    it("api diz em andamento, mesmo com o fim no passado: não desbota", () => {
      expect(ehEncerrado(p("2025-02-01", "2025-12-10", true), hoje)).toBe(false);
    });
    it("vigente: não desbota", () => {
      expect(ehEncerrado(p("2026-02-01", "2026-12-10", true), hoje)).toBe(false);
    });
    it("futuro: não desbota", () => {
      expect(ehEncerrado(p("2027-02-01", "2027-12-10", false), hoje)).toBe(false);
    });
  });
});
