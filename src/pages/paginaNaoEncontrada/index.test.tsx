import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ token: "" }));
vi.mock("@/store/auth", () => ({
  useAuthStore: (sel: (s: unknown) => unknown) => sel({ data: { token: auth.token } }),
}));
vi.mock("@/components/templates/baseTemplate", () => ({
  default: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

import PaginaNaoEncontrada, { DICA_PADRAO } from ".";

const abrir = (dica?: string) =>
  render(
    <MemoryRouter>
      <PaginaNaoEncontrada dica={dica} />
    </MemoryRouter>,
  );

describe("PaginaNaoEncontrada (tickets/070)", () => {
  beforeEach(() => {
    auth.token = "";
  });

  it("título em h1 e a dica padrão", () => {
    abrir();
    expect(screen.getByRole("heading", { level: 1, name: "Página não encontrada" })).toBeInTheDocument();
    expect(screen.getByText(DICA_PADRAO)).toBeInTheDocument();
  });

  it("deslogado: só o link para a página inicial", () => {
    abrir();
    expect(screen.getByRole("link", { name: "Ir para a página inicial" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: "Ir para o painel" })).toBeNull();
  });

  it("logado: também o link para o painel", () => {
    auth.token = "t";
    abrir();
    expect(screen.getByRole("link", { name: "Ir para o painel" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: "Ir para a página inicial" })).toBeInTheDocument();
  });

  it("aceita outra dica (página do cursinho)", () => {
    abrir("Este endereço não existe ou a página do cursinho não está ativa.");
    expect(screen.getByText("Este endereço não existe ou a página do cursinho não está ativa.")).toBeInTheDocument();
    expect(screen.queryByText(DICA_PADRAO)).toBeNull();
  });
});
