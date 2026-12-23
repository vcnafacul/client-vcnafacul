import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { BaseRoutes } from "./baseRoutes";
import PaginaNaoEncontrada from "../pages/paginaNaoEncontrada";

vi.mock("../services/news/getNews", () => ({
  getNews: vi.fn().mockResolvedValue({ data: [] }),
}));

function Endereco() {
  return <p data-testid="endereco">{useLocation().pathname}</p>;
}

// Mesma árvore da rota curinga do PlatformRoutes, com o BaseTemplate real:
// fora do BaseRoutes ele fica sem contexto e a tela vira "Algo deu errado".
const abrir = (caminho: string) =>
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route element={<BaseRoutes />}>
          <Route
            path="*"
            element={
              <>
                <PaginaNaoEncontrada />
                <Endereco />
              </>
            }
          />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

describe("rota curinga (tickets/070)", () => {
  it("endereço que não existe mostra a 404 sem trocar a URL", async () => {
    abrir("/rota-que-nao-existe");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Página não encontrada" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("endereco")).toHaveTextContent("/rota-que-nao-existe");
  });
});
