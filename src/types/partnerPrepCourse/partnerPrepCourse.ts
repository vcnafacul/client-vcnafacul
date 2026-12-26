export interface Representative {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** O vínculo ativo dele neste cursinho, para inativar (tickets/077 04). */
  collaboratorId?: string | null;
}

/** O convite de representante em aberto (tickets/075 02). */
export interface RepresentativeInvite {
  id: string;
  email: string;
  status: "pendente" | "expirado";
  expiresAt: string;
  roles: { id: string; name: string }[];
  /** Só ao criar e reenviar: `false` = gravou, mas o e-mail não saiu. */
  emailSent?: boolean;
}

export interface PartnerPrepCourse {
  id: string;
  geo: {
    id: string;
    name: string;
    category: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
    phone: string;
  };
  /** `null`: cursinho sem representante (tickets/075 01). */
  representative: Representative | null;
  /** Ausente se a api ainda não o devolve. */
  representativeInvite?: RepresentativeInvite | null;
  logo: string;
  agreement: string;
  thumbnail: string;
  numberStudents: number;
  numberMembers: number;
  createdAt: string;
  updatedAt: string;
}
