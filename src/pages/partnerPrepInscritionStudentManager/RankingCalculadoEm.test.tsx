import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RankingCalculadoEm } from "./RankingCalculadoEm";
import { textoCalculadoEm } from "./textoCalculadoEm";

describe("RankingCalculadoEm", () => {
  it("mostra data e hora local do cálculo", () => {
    // 15:42 no fuso local, independente do fuso da máquina do teste
    const calculadoEm = new Date(2026, 10, 29, 15, 42).toISOString();
    render(<RankingCalculadoEm calculadoEm={calculadoEm} />);
    expect(screen.getByText("Ranking calculado em 29/11/2026 15:42")).toBeInTheDocument();
  });

  it("não mostra nada sem ranking calculado", () => {
    const { container } = render(<RankingCalculadoEm calculadoEm={null} />);
    expect(container).toBeEmptyDOMElement();
    expect(textoCalculadoEm(undefined)).toBe("");
  });
});
