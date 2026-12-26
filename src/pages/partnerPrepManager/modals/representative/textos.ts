import { toast } from "@/lib/toast";
import { dataCurta } from "@/pages/managerCollaborator/modals/textosDosConvites";
import type { RepresentativeInvite } from "@/types/partnerPrepCourse/partnerPrepCourse";

/** O e-mail pode não sair com o convite já gravado: o admin precisa saber. */
export function avisarEnvio(convite: RepresentativeInvite, sucesso: string) {
  if (convite.emailSent === false) {
    toast.warning(
      `O convite foi gravado, mas o e-mail para ${convite.email} não saiu. Use “Reenviar” no detalhe do cursinho.`,
      { autoClose: false },
    );
  } else {
    toast.success(sucesso);
  }
}

export const validadeDoConvite = (c: RepresentativeInvite) =>
  c.status === "expirado"
    ? `Venceu em ${dataCurta(c.expiresAt)}`
    : `Vale até ${dataCurta(c.expiresAt)}`;
