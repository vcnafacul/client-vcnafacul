import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { heroData } from "../../data/heroData";
import { HeroTriptych } from "./HeroTriptych";

describe("HeroTriptych", () => {
  // O whileInView do motion usa IntersectionObserver, que o jsdom não tem.
  beforeAll(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  // tickets/059/04: o codemod levou o texto de apoio para text-caption (12px); antes ia a 14px.
  it("texto de apoio do pré-cadastro usa text-body", () => {
    render(<HeroTriptych personas={heroData.personas} />);

    const texto = screen.getByText(
      "Receba avisos da plataforma e ganhe acesso na abertura.",
    );
    expect(texto).toHaveClass("text-body");
    expect(texto).not.toHaveClass("text-caption");
  });
});
