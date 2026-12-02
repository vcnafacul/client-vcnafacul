import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import Header, { HeaderData } from "@/components/organisms/header";
import { BaseTemplateContext } from "@/context/baseTemplateContext";

/*
  tickets/065-01: o "Login" do topo, na página de inscrição, leva o caminho da
  inscrição no ?voltar= para a pessoa cair de volta nela depois de entrar.
*/
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "", user: {}, profiles: [], permissao: {} } }),
}));
vi.mock("@/components/organisms/centralNotificacoes", () => ({ SinoDaCentral: () => null }));

const item = (id: number, name: string, link: string) => ({
  Home_Menu_Item_id: { id, name, link, target: "_self" },
});
const header: HeaderData = {
  pageLinks: [],
  socialLinks: [],
  userNavigationSign: [item(1, "Cadastro", "/cadastro"), item(2, "Login", "/login")],
  userNavigationLogged: [],
};

const montar = (caminho: string) =>
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <BaseTemplateContext.Provider value={{ header, hasFooter: false }}>
        <Header solid />
      </BaseTemplateContext.Provider>
    </MemoryRouter>,
  );

const linksDeLogin = () =>
  screen
    .getAllByRole("link")
    .map((a) => a.getAttribute("href"))
    .filter((href) => href?.startsWith("/login"));

describe("Header — Login na página de inscrição (065-01)", () => {
  it("leva o voltar da inscrição", () => {
    montar("/cursinho/inscricao/abc");
    const links = linksDeLogin();
    expect(links.length).toBeGreaterThan(0);
    links.forEach((href) =>
      expect(href).toBe("/login?voltar=%2Fcursinho%2Finscricao%2Fabc"),
    );
  });

  it("nas outras páginas, o login continua indo para o dashboard", () => {
    montar("/");
    const links = linksDeLogin();
    expect(links.length).toBeGreaterThan(0);
    links.forEach((href) => expect(href).toBe("/login"));
  });
});
