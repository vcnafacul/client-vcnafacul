import { ModalCreatePrepCourse } from "@/pages/partnerPrepManager/modals/ModalCreatePrepCourse";
import type { RespostaFalsa, RotaFalsa } from "../fetchFalso";
import { Vitrine } from "../tipos";

const rotas = (perfis: RespostaFalsa): RotaFalsa[] => [
  { caminho: /\/role\/all$/, resposta: perfis },
  {
    caminho: /\/search-geo-by-name$/,
    resposta: {
      corpo: [
        { id: "g1", name: "Cursinho Popular Semear" },
        { id: "g2", name: "Cursinho Popular Professora Maria Aparecida de São Carlos" },
      ],
    },
  },
  {
    metodo: "POST",
    caminho: /\/partner-prep-course$/,
    resposta: {
      status: 409,
      corpo: {
        message: "Já representa outro cursinho",
        code: "REPRESENTS_ANOTHER_PREP_COURSE",
        prepCourseName: "Cursinho Popular Professora Maria Aparecida de São Carlos",
      },
    },
  },
];

const perfis = [
  "Gestor",
  "Coordenador pedagógico",
  "Professor",
  "Secretaria",
  "Responsável por matrículas e listas de espera",
].map((name, i) => ({
  id: `p${i}`,
  name,
  base: true,
  gerenciarPermissoesCursinho: i === 0,
}));

const render = () => <ModalCreatePrepCourse isOpen onSuccess={() => {}} />;

/** Cadastro de cursinho pela administração, com o convite (tickets/075 03). */
export const vitrineCriarCursinho: Vitrine = {
  slug: "criar-cursinho",
  titulo: "Cadastro de cursinho (admin)",
  arquivo: "src/pages/partnerPrepManager/modals/ModalCreatePrepCourse/index.tsx",
  estados: [
    {
      slug: "vazio",
      titulo: "Vazio (ao enviar, a pessoa já representa outro cursinho)",
      rotas: rotas({ corpo: perfis }),
      render,
    },
    {
      slug: "carregando",
      titulo: "Carregando os perfis",
      rotas: rotas({ atraso: Infinity }),
      render,
    },
    {
      slug: "erro",
      titulo: "Erro ao carregar os perfis",
      rotas: rotas({ status: 500 }),
      render,
    },
  ],
};
