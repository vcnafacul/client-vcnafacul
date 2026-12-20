import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RankingCalculadoEm } from "./RankingCalculadoEm";
import { textoCalculadoEm } from "./textoCalculadoEm";

describe("RankingCalculadoEm", () => {
  it("mostra data e hora no fuso de São Paulo, qualquer que seja o fuso do aparelho", () => {
    // 18:42 UTC = 15:42 em São Paulo
    render(<RankingCalculadoEm calculadoEm="2026-11-29T18:42:00Z" />);
    expect(screen.getByText("Ranking calculado em 29/11/2026 às 15:42")).toBeInTheDocument();
  });

  it("não mostra nada sem ranking calculado", () => {
    const { container } = render(<RankingCalculadoEm calculadoEm={null} />);
    expect(container).toBeEmptyDOMElement();
    expect(textoCalculadoEm(undefined)).toBe("");
  });
});
