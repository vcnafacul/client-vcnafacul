import { ModalShowPrepCourse } from "@/pages/partnerPrepManager/modals/ModalShowPrepCourse";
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

export const vitrineDetalheDoCursinho: Vitrine = {
  slug: "detalhe-do-cursinho",
  titulo: "Detalhe do cursinho (admin)",
  arquivo:
    "src/pages/partnerPrepManager/modals/ModalShowPrepCourse/modalPrepCoursePrincipal.tsx",
  estados: [
    {
      slug: "com-representante",
      titulo: "Com representante",
      render: () => <ModalShowPrepCourse isOpen prepCourse={comRepresentante} />,
    },
    {
      slug: "sem-representante",
      titulo: "Sem representante",
      render: () => (
        <ModalShowPrepCourse
          isOpen
          prepCourse={{ ...comRepresentante, representative: null }}
        />
      ),
    },
  ],
};
