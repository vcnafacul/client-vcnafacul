import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { emFrase } from "@/lib/perfis";
import { toast } from "@/lib/toast";
import { AVISO_REENVIAR } from "@/pages/managerCollaborator/modals/textosDosConvites";
import {
  cancelRepresentativeInvite,
  RepresentativeConflict,
  resendRepresentativeInvite,
} from "@/services/prepCourse/prepCourse/representative";
import { useAuthStore } from "@/store/auth";
import type { RepresentativeInvite } from "@/types/partnerPrepCourse/partnerPrepCourse";
import { useState } from "react";
import { OtherPrepCourseNotice } from "./OtherPrepCourseNotice";
import { avisarEnvio, validadeDoConvite } from "./textos";

/** O convite de representante em aberto, com Reenviar e Cancelar (075/03). */
export function RepresentativeInviteCard({
  prepCourseId,
  convite,
  onChanged,
}: {
  prepCourseId: string;
  convite: RepresentativeInvite;
  onChanged: (convite: RepresentativeInvite | null) => void;
}) {
  const {
    data: { token },
  } = useAuthStore();
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [conflito, setConflito] = useState<RepresentativeConflict | null>(null);
  const vencido = convite.status === "expirado";

  const agir = async (acao: () => Promise<void>) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      await acao();
    } catch (e) {
      const erro = e as Error;
      if (!(erro instanceof RepresentativeConflict)) toast.error(erro.message);
      else if (erro.code === "COLLABORATOR_OF_THIS_PREP_COURSE")
        toast.error(
          `${convite.email} já faz parte deste cursinho. Edite as informações e escolha o representante de novo para fazer a troca na hora.`,
        );
      else setConflito(erro);
    } finally {
      setOcupado(false);
    }
  };

  const reenviar = () =>
    agir(async () => {
      const novo = await resendRepresentativeInvite(token, prepCourseId);
      avisarEnvio(novo, "Convite reenviado. O link anterior deixou de valer.");
      onChanged(novo);
    });

  const cancelar = () =>
    agir(async () => {
      await cancelRepresentativeInvite(token, prepCourseId);
      toast.success("Convite cancelado.");
      onChanged(null);
    });

  return (
    <section
      aria-label="Convite de representante"
      className="flex flex-col gap-3 rounded-lg border border-border p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-body font-semibold text-foreground">
          Convite de representante
        </h3>
        <StatusBadge variant={vencido ? "destructive" : "warning"} look="tint">
          {vencido ? "Vencido" : "Pendente"}
        </StatusBadge>
      </div>
      <div className="min-w-0 text-body text-muted-foreground">
        <p className="break-words font-medium text-foreground">{convite.email}</p>
        <p>{validadeDoConvite(convite)}</p>
        {convite.roles.length > 0 && (
          <p className="break-words">
            Perfis: {emFrase(convite.roles.map((r) => r.name))}
          </p>
        )}
        {vencido && (
          <p className="mt-1 text-foreground">
            O link não vale mais. Reenvie para gerar um novo, com mais 7 dias.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={ocupado}
          title={AVISO_REENVIAR}
          onClick={reenviar}
        >
          Reenviar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="text-destructive"
          disabled={ocupado}
          onClick={() => setConfirmando(true)}
        >
          Cancelar convite
        </Button>
      </div>

      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent className="max-w-[min(400px,calc(100vw-2rem))]">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar o convite?</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              O link enviado para {convite.email} deixa de valer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter convite</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={cancelar}>
              Cancelar convite
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <OtherPrepCourseNotice
        conflito={conflito}
        email={convite.email}
        onClose={() => setConflito(null)}
      />
    </section>
  );
}
