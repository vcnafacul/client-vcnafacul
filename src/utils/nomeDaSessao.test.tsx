import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import Header from "@/components/organisms/header";
import { BaseTemplateContext } from "@/context/baseTemplateContext";
import { Greeting } from "@/pages/dashboard/components/Greeting";
import { nomeDaSessao } from "./nomeDaSessao";
import { UsuarioDaSessao, useAuthStore } from "@/store/auth";

vi.mock("@/components/organisms/centralNotificacoes", () => ({ SinoDaCentral: () => null }));

const item = (name: string, link: string) => ({
  Home_Menu_Item_id: { id: 1, name, link, target: "_self" },
});

const entrar = (user: UsuarioDaSessao) =>
  useAuthStore.getState().doAuth({ user, token: "t", permissao: {}, profiles: [] });

afterEach(() => useAuthStore.getState().logout());

describe("nome de quem está logado nas telas (073/01)", () => {
  it.each([
    ["só apelido", { nickname: "Aninha" }, /^(Bom dia|Boa tarde|Boa noite), Aninha$/],
    ["token atual", { firstName: "Ana" }, /^(Bom dia|Boa tarde|Boa noite), Ana$/],
    ["sem nome nenhum", {}, /^(Bom dia|Boa tarde|Boa noite)$/],
  ])("saudação — %s", (_, nomes, esperado) => {
    entrar({ email: "ana@teste.com", ...nomes });
    render(
      <MemoryRouter>
        <Greeting view="estudo" views={["estudo"]} onViewChange={() => {}} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(esperado);
  });

  it("salvar o nome tira o apelido antigo até o próximo token", () => {
    entrar({ email: "ana@teste.com", firstName: "Ana", nickname: "Ana" });
    useAuthStore
      .getState()
      .updateAccount({ email: "ana@teste.com", firstName: "Bia", nickname: undefined });
    expect(nomeDaSessao(useAuthStore.getState().data.user)).toBe("Bia");
  });

  it("cabeçalho mostra o apelido", () => {
    entrar({ email: "ana@teste.com", nickname: "aninha" });
    render(
      <MemoryRouter>
        <BaseTemplateContext.Provider
          value={{
            header: {
              pageLinks: [],
              socialLinks: [],
              userNavigationSign: [item("Cadastro", "/cadastro"), item("Login", "/login")],
              userNavigationLogged: [item("Meu painel", "/dashboard")],
            },
            hasFooter: false,
          }}
        >
          <Header solid />
        </BaseTemplateContext.Provider>
      </MemoryRouter>,
    );
    expect(screen.getAllByText(/Aninha/).length).toBeGreaterThan(0);
  });
});
