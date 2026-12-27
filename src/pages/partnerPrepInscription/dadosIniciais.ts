import { StudentInscriptionDTO } from "@/dtos/student/studentInscriptionDTO";
import { paraDataValida } from "@/lib/datasBr";

type Campos = Pick<
  StudentInscriptionDTO,
  | "firstName"
  | "lastName"
  | "socialName"
  | "whatsapp"
  | "street"
  | "number"
  | "complement"
  | "neighborhood"
  | "postalCode"
  | "city"
  | "state"
>;

/**
 * O que a api devolve para preencher a inscrição. Só o id e o e-mail são
 * certos: o resto vem de um cadastro anterior, que pode não existir
 * (tickets/073 04).
 */
export type DadosParaInscricao = {
  id: string;
  email: string;
  birthday?: string | Date | null;
  /** Telefone da conta; sai quando a api mandar o `whatsapp`. */
  phone?: string | null;
} & { [C in keyof Campos]?: Campos[C] | null };

/** Os dados com que o formulário abre; o que não veio fica em branco. */
export const dadosIniciais = (
  res: DadosParaInscricao,
): Partial<StudentInscriptionDTO> => ({
  userId: res.id,
  email: res.email,
  firstName: res.firstName || "",
  lastName: res.lastName || "",
  socialName: res.socialName || "",
  whatsapp: res.whatsapp || res.phone || "",
  birthday: paraDataValida(res.birthday),
  street: res.street || "",
  number: res.number || 0,
  complement: res.complement || "",
  neighborhood: res.neighborhood || "",
  postalCode: res.postalCode || "",
  city: res.city || "",
  state: res.state || "",
});
