import { VolunteersSection } from "@/pages/homeV2/sections/VolunteersSection";
import { RotaFalsa } from "../fetchFalso";
import { Vitrine } from "../tipos";

/**
 * Mosaico de colaboradores com foto que não carrega (tickets/070): a api dá 404 e
 * o endereço antigo do FTP também não tem a foto. O cartão tem de ficar como o de
 * quem não tem foto (nome e função), sem a imagem quebrada.
 */
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="#0B2747"/><circle cx="80" cy="64" r="30" fill="#FF7600"/><rect x="36" y="104" width="88" height="40" rx="20" fill="#FF7600"/></svg>`;

const rotas: RotaFalsa[] = [
  {
    caminho: /\/collaborator\/.+\/photo$/,
    resposta: (url) =>
      decodeURIComponent(url.pathname).includes("collaborators/")
        ? { corpo: { buffer: btoa(SVG), contentType: "image/svg+xml" } }
        : { status: 404, corpo: { message: "Not Found" } },
  },
];

const data = [
  { id: 1, name: "Ana Souza", role: "Professora de Matemática", imageKey: "collaborators/ana.svg" },
  { id: 2, name: "Bruno Lima", role: "Coordenador", imageKey: "foto-perdida-1.jpg" },
  { id: 3, name: "Carla Dias", role: "Professora de Redação", imageKey: null },
  { id: 4, name: "Diego Alves", role: "Monitor", imageKey: "foto-perdida-2.jpg" },
  { id: 5, name: "Elisa Rocha", role: "Professora de Física", imageKey: "collaborators/elisa.svg" },
];

export const vitrineFotoDeColaborador: Vitrine = {
  slug: "foto-de-colaborador",
  titulo: "Mosaico de colaboradores (foto que não carrega)",
  arquivo: "src/pages/homeV2/sections/VolunteersSection/VolunteerTile.tsx",
  estados: [
    {
      slug: "fotos-quebradas",
      titulo: "2 com foto, 2 com foto que não carrega, 1 sem foto",
      rotas,
      render: () => <VolunteersSection id="vitrine-colaboradores" data={data} />,
    },
  ],
};
