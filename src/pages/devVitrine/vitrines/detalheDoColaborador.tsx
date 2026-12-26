import { ShowInfo } from "@/pages/managerCollaborator/modals/showInfo";
import { Vitrine } from "../tipos";
import { ReativacaoRecusadaDemo } from "./ReativacaoRecusadaDemo";

/** Detalhe do colaborador que é o representante do cursinho (tickets/077 04). */
const representante = {
  id: "c1",
  photo: "",
  description: "Representante Cursinho",
  actived: true,
  isRepresentative: true,
  lastAccess: new Date("2026-12-01T10:00:00Z"),
  createdAt: new Date("2025-01-10T12:00:00Z"),
  updatedAt: new Date("2026-01-10T12:00:00Z"),
  userId: "u1",
  name: "Maria Aparecida dos Santos Oliveira",
  email: "maria.aparecida@exemplo.com",
  phone: "11999998888",
  role: { id: "r1", name: "Coordenação" },
  roles: [{ id: "r1", name: "Coordenação" }],
};
const rotas = [
  { caminho: /\/frentes$/, resposta: { corpo: { frentes: [], materias: [] } } },
];
const abrir = (
  isRepresentative: boolean,
  actived = true,
  handleActive = async () => true,
) => (
  <ShowInfo
    isOpen
    handleClose={() => {}}
    collaborator={{ ...representante, isRepresentative, actived }}
    handleActive={handleActive}
    handleDescription={async () => {}}
    openUpdateRole={() => {}}
    handleExcluir={async () => true}
  />
);

export const vitrineDetalheDoColaborador: Vitrine = {
  slug: "detalhe-do-colaborador",
  titulo: "Detalhe do colaborador",
  arquivo: "src/pages/managerCollaborator/modals/showInfo.tsx",
  estados: [
    {
      slug: "representante",
      titulo: "Representante",
      rotas,
      render: () => abrir(true),
    },
    {
      slug: "comum",
      titulo: "Colaborador comum",
      rotas,
      render: () => abrir(false),
    },
    {
      slug: "ativa-em-outro",
      titulo: "Inativa: ao ativar, recusa por estar em outro cursinho (077/03)",
      rotas,
      render: () => (
        <ReativacaoRecusadaDemo
          aviso={{
            nome: representante.name,
            cursinho:
              "Cursinho Popular Comunitário Professora Maria Firmina dos Reis",
          }}
        >
          {(ativar) => abrir(false, false, ativar)}
        </ReativacaoRecusadaDemo>
      ),
    },
  ],
};
