import { Vitrine } from "../tipos";
import { CriarCursinho, EditarCursinho } from "./LocalizaMapaDemo";

/**
 * Pin do mapa do Localiza Cursinho no painel: abrir a edição não pode levar o pin
 * para o centro do CEP salvo, nem salvar qualquer campo pode gravar esse ponto.
 * O CEP e o endereço do clique vêm de serviços externos (BrasilAPI, Nominatim): na
 * verificação com Playwright, simular com `page.route`.
 */
export const vitrineLocalizaMapa: Vitrine = {
  slug: "localiza-mapa",
  titulo: "Localiza Cursinho: pin do mapa no painel",
  arquivo: "src/pages/dashGeo/modals/modalEditDashGeo/index.tsx",
  estados: [
    {
      slug: "editar",
      titulo: "Editar cursinho salvo no bairro",
      // o que o Salvar envia fica em window.__ultimoPutGeo, para conferir a coordenada
      rotas: [
        {
          metodo: "PUT",
          caminho: /\/geo$/,
          resposta: (_url, init) => {
            (window as unknown as { __ultimoPutGeo?: unknown }).__ultimoPutGeo = JSON.parse(
              String(init?.body ?? "{}"),
            );
            return { corpo: {} };
          },
        },
      ],
      render: () => <EditarCursinho />,
    },
    { slug: "criar", titulo: "Criar cursinho", render: () => <CriarCursinho /> },
  ],
};
