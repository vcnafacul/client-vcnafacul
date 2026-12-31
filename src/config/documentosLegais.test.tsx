import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CookieBar } from "@/components/organisms/cookieBar";
import MenuItem from "@/components/molecules/menuItems";
import Step2 from "@/components/organisms/registerForm/setps/step2";
import { footer } from "@/pages/homeLegacy/data";
import { PartnerPrepInscriptionStep0 } from "@/pages/partnerPrepInscription/steps/partnerPrepInscriptionStep0";

/*
  tickets/090: endereços escritos por extenso de propósito — são os nomes dos
  arquivos no servidor. Trocar aqui só se o arquivo mudar de nome lá.
*/
const TERMOS = "https://vcnafacul.com.br/docs/Termos_de_Uso.pdf";
const POLITICA =
  "https://vcnafacul.com.br/docs/Pol%C3%ADtica_de_Privacidade.pdf";

const esperarLink = (nome: RegExp, href: string) => {
  const link = screen.getByRole("link", { name: nome });
  expect(link).toHaveAttribute("href", href);
  expect(link).toHaveAttribute("target", "_blank");
};

describe("links dos termos e da política (tickets/090)", () => {
  beforeEach(() => localStorage.clear());

  it("cadastro", () => {
    render(<Step2 dataUser={{} as never} next={vi.fn()} onRegister={vi.fn()} />);
    esperarLink(/termos de uso/, TERMOS);
    esperarLink(/políticas de privacidade/, POLITICA);
  });

  it("aviso de cookies", () => {
    render(<CookieBar />);
    esperarLink(/Política de Privacidade/, POLITICA);
  });

  it("rodapé", () => {
    render(
      <MemoryRouter>
        <MenuItem itemsMenu={footer.sitemapLinks} solid={false} />
      </MemoryRouter>,
    );
    esperarLink(/Termos de Serviço/, TERMOS);
    esperarLink(/Política de Privacidade/, POLITICA);
  });

  it("inscrição no processo seletivo", () => {
    render(
      <PartnerPrepInscriptionStep0
        start={vi.fn()}
        description={[]}
        partnerId="p1"
        inscription={
          { name: "PS", description: "", startDate: new Date(), endDate: new Date() } as never
        }
      />,
    );
    esperarLink(/Política de Privacidade/, POLITICA);
  });
});
