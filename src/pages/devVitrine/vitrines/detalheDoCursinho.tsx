import { ModalShowPrepCourse } from "@/pages/partnerPrepManager/modals/ModalShowPrepCourse";
import type { RespostaFalsa, RotaFalsa } from "../fetchFalso";
import { PartnerPrepCourse } from "@/types/partnerPrepCourse/partnerPrepCourse";
import { Vitrine } from "../tipos";

/** Detalhe do cursinho no Gerenciamento de Cursinho (admin). */
const comRepresentante: PartnerPrepCourse = {
  id: "1",
  geo: {
    id: "1",
    name: "Cursinho Popular Semear",
    category: "Cursinho popular",
    street: "Avenida Paulista",
    number: "1000",
    complement: "",
    neighborhood: "Bela Vista",
    city: "São Paulo",
    state: "SP",
    phone: "1133334444",
  },
  representative: {
    id: "r",
    name: "Maria Aparecida dos Santos Oliveira",
    email: "maria.aparecida@exemplo.com",
    phone: "11999998888",
    collaboratorId: "c1",
  },
  logo: "",
  agreement: "",
  thumbnail: "",
  numberStudents: 40,
  numberMembers: 6,
  createdAt: "2025-01-10T12:00:00.000Z",
  updatedAt: "2026-01-10T12:00:00.000Z",
};

const perfis = [
  "Gestor",
  "Coordenador pedagógico",
  "Professor",
  "Secretaria",
  "Corretor de redação",
  "Responsável por matrículas e listas de espera",
].map((name, i) => ({
  id: `p${i}`,
  name,
  base: true,
  gerenciarPermissoesCursinho: i === 0,
}));

const convite = (status: "pendente" | "expirado") => ({
  id: "i",
  email: "joao.pedro.albuquerque.figueiredo@exemplo.com",
  status,
  expiresAt: "2027-01-08T15:00:00.000Z",
  roles: perfis.slice(0, 2),
});

/** O envio responde `envio`; reenviar devolve o convite e cancelar o apaga. */
const rotas = (envio: RespostaFalsa): RotaFalsa[] => [
  { caminho: /\/representative-roles$/, resposta: { corpo: perfis } },
  { metodo: "POST", caminho: /\/representative-invite$/, resposta: envio },
  {
    metodo: "POST",
    caminho: /\/representative-invite\/resend$/,
    resposta: { status: 201, corpo: { ...convite("pendente"), emailSent: true } },
  },
  { metodo: "DELETE", caminho: /\/representative-invite$/, resposta: {} },
  {
    metodo: "PUT",
    caminho: /\/representative\/1$/,
    resposta: {
      corpo: {
        id: "u2",
        name: "João Pedro de Albuquerque Figueiredo",
        email: convite("pendente").email,
        phone: "11988887777",
        collaboratorId: "c2",
      },
    },
  },
];

export const vitrineDetalheDoCursinho: Vitrine = {
  slug: "detalhe-do-cursinho",
  titulo: "Detalhe do cursinho (admin)",
  arquivo:
    "src/pages/partnerPrepManager/modals/ModalShowPrepCourse/modalPrepCoursePrincipal.tsx",
  estados: [
    {
      slug: "com-representante",
      titulo: "Com representante (trocar: a pessoa já é colaboradora daqui)",
      rotas: rotas({
        status: 409,
        corpo: {
          message: "Já é colaborador deste cursinho",
          code: "COLLABORATOR_OF_THIS_PREP_COURSE",
          userId: "u2",
          name: "João Pedro de Albuquerque Figueiredo",
          active: false,
          roles: perfis.slice(2, 4),
        },
      }),
      render: () => <ModalShowPrepCourse isOpen prepCourse={comRepresentante} />,
    },
    {
      slug: "sem-representante",
      titulo: "Sem representante (convidar: a pessoa está em outro cursinho)",
      rotas: rotas({
        status: 409,
        corpo: {
          message: "Ativa em outro cursinho",
          code: "ACTIVE_IN_ANOTHER_PREP_COURSE",
          prepCourseName: "Cursinho Popular Professora Maria Aparecida de São Carlos",
        },
      }),
      render: () => (
        <ModalShowPrepCourse
          isOpen
          prepCourse={{ ...comRepresentante, representative: null }}
        />
      ),
    },
    {
      slug: "convite-pendente",
      titulo: "Com representante e convite pendente",
      rotas: rotas({
        status: 201,
        corpo: { ...convite("pendente"), emailSent: true },
      }),
      render: () => (
        <ModalShowPrepCourse
          isOpen
          prepCourse={{
            ...comRepresentante,
            representativeInvite: convite("pendente"),
          }}
        />
      ),
    },
    {
      slug: "convite-vencido",
      titulo: "Sem representante e convite vencido",
      rotas: rotas({
        status: 201,
        corpo: { ...convite("pendente"), emailSent: false },
      }),
      render: () => (
        <ModalShowPrepCourse
          isOpen
          prepCourse={{
            ...comRepresentante,
            representative: null,
            representativeInvite: convite("expirado"),
          }}
        />
      ),
    },
  ],
};
