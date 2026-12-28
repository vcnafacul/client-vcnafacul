import { Auth } from "@/store/auth";
import { Afinidade } from "../partnerPrepCourse/afinidades";

export type UserMe = Auth & {
  id: string;
  nickname?: string | null;
  socialName?: string;
  useSocialName: boolean;
  email: string;
  street?: string;
  number?: number;
  complement?: string;
  neighborhood?: string;
  postalCode?: string;
  /** Também `true` para o inativo: ver `dadosDoColaborador.ativo`. */
  collaborator: boolean;
  /** tickets/074: nome e telefone do cadastro de colaborador, não da conta. */
  dadosDoColaborador?: {
    firstName: string;
    lastName: string;
    socialName?: string | null;
    useSocialName: boolean;
    phone: string;
    ativo: boolean;
  };
  collaboratorDescription?: string | null;
  collaboratorPhoto?: string | null;
  collaboratorFrentes?: string[]; // IDs das frentes selecionadas
  afinidades?: Afinidade[];
  /** tickets/068 07: com matrícula ativa, o cadastro fica com o cursinho. */
  cadastroBloqueado?: boolean;
};
