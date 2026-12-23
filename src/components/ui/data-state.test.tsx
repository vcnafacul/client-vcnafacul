import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./data-state";

describe("EmptyState", () => {
  it("sem titleAs, o título continua num p (listas)", () => {
    render(<EmptyState title="Nenhuma prova cadastrada" />);
    expect(screen.getByText("Nenhuma prova cadastrada").tagName).toBe("P");
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("titleAs h1 vira o título da página", () => {
    render(<EmptyState titleAs="h1" title="Página não encontrada" />);
    expect(screen.getByRole("heading", { level: 1, name: "Página não encontrada" })).toBeInTheDocument();
  });
});
