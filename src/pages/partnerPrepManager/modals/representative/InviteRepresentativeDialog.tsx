import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { funcoesValidas } from "@/lib/perfis";
import { toast } from "@/lib/toast";
import {
  inviteRepresentative,
  promoteRepresentative,
  RepresentativeConflict,
} from "@/services/prepCourse/prepCourse/representative";
import { useAuthStore } from "@/store/auth";
import type { PartnerPrepCourse } from "@/types/partnerPrepCourse/partnerPrepCourse";
import { useState } from "react";
import { ConfirmPromotion, type Promotion } from "./ConfirmPromotion";
import { OtherPrepCourseNotice } from "./OtherPrepCourseNotice";
import { RepresentativeRolesField } from "./RepresentativeRolesField";
import { avisarEnvio } from "./textos";
import { useRepresentativeRoles } from "./useRepresentativeRoles";

const FORM = "convidar-representante";

/** Função quando o valor novo depende do atual (contagens). */
export type MudancaDoCursinho =
  | Partial<PartnerPrepCourse>
  | ((atual: PartnerPrepCourse) => Partial<PartnerPrepCourse>);

/**
 * Convidar o representante, ou trocar o atual (tickets/075 03). Quem já é
 * colaborador do cursinho é promovido na hora, depois de o admin confirmar.
 */
export function InviteRepresentativeDialog({
  prepCourse,
  onClose,
  onChanged,
}: {
  prepCourse: PartnerPrepCourse;
  onClose: () => void;
  onChanged: (mudou: MudancaDoCursinho) => void;
}) {
  const {
    data: { token },
  } = useAuthStore();
  const lista = useRepresentativeRoles(prepCourse.id);
  const [email, setEmail] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [antigoRoleIds, setAntigoRoleIds] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [conflito, setConflito] = useState<RepresentativeConflict | null>(null);

  const atual = prepCourse.representative;
  const convite = prepCourse.representativeInvite;
  const perfisDoAntigo = atual
    ? { previousRepresentativeRoleIds: antigoRoleIds }
    : {};
  const pronto =
    !!email.trim() &&
    funcoesValidas(roleIds) &&
    (!atual || funcoesValidas(antigoRoleIds));

  const nomesDe = (ids: string[]) =>
    (lista.roles ?? []).filter((r) => ids.includes(r.id)).map((r) => r.name);

  const convidar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!pronto || enviando) return;
    setEnviando(true);
    try {
      const novo = await inviteRepresentative(token, prepCourse.id, {
        email: email.trim(),
        roleIds,
        ...perfisDoAntigo,
      });
      avisarEnvio(novo, `Convite enviado para ${novo.email}.`);
      onChanged({ representativeInvite: novo });
      onClose();
    } catch (e) {
      recusar(e as Error);
    } finally {
      setEnviando(false);
    }
  };

  const recusar = (e: Error) => {
    if (!(e instanceof RepresentativeConflict)) {
      toast.error(e.message);
      return;
    }
    const { userId, name, active, roles } = e.data;
    if (e.code !== "COLLABORATOR_OF_THIS_PREP_COURSE" || !userId) {
      setConflito(e);
      return;
    }
    setPromotion({
      userId,
      nome: name || email.trim(),
      ativa: active !== false,
      perfisAtuais: (roles ?? []).map((r) => r.name),
      perfisNovos: nomesDe(roleIds),
      antigo: atual ? { nome: atual.name, perfis: nomesDe(antigoRoleIds) } : null,
    });
  };

  const promover = async () => {
    if (!promotion || enviando) return;
    const { userId, ativa } = promotion;
    setPromotion(null);
    setEnviando(true);
    try {
      const representative = await promoteRepresentative(token, prepCourse.id, {
        representative: userId,
        roleIds,
        ...perfisDoAntigo,
      });
      toast.success(`${representative.name} agora representa o cursinho.`);
      onChanged((c) => ({
        representative,
        // a api cancela o convite que estava em aberto
        representativeInvite: null,
        // a contagem é só de ativos
        numberMembers: c.numberMembers + (ativa ? 0 : 1),
      }));
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <Dialog open onOpenChange={(aberto) => !aberto && onClose()}>
        {/* R32: tem formulário, clicar fora não fecha. */}
        <DialogContent size="lg" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>
              {atual ? "Trocar representante" : "Convidar representante"}
            </DialogTitle>
            <DialogDescription>
              O convite vai por e-mail e vale 7 dias.
              {atual && ` ${atual.name} continua no cargo até o convite ser aceito.`}
              {convite &&
                ` O convite em aberto para ${convite.email} será cancelado.`}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="px-0.5">
            <form id={FORM} onSubmit={convidar} className="flex flex-col gap-5 pb-1">
              <Field label="E-mail de quem vai representar" required>
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  placeholder="nome@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <RepresentativeRolesField
                lista={lista}
                idPrefixo="novo"
                titulo="Perfis de quem vai representar"
                marcadas={roleIds}
                onChange={setRoleIds}
                avisarSemGestao
              />
              {/* carregando ou com erro, a lista de cima já diz */}
              {atual && lista.roles && !lista.erro && (
                <RepresentativeRolesField
                  lista={lista}
                  idPrefixo="antigo"
                  titulo={`Novos perfis de ${atual.name}`}
                  marcadas={antigoRoleIds}
                  onChange={setAntigoRoleIds}
                />
              )}
            </form>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" form={FORM} disabled={!pronto || enviando}>
              {enviando ? "Enviando…" : "Enviar convite"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmPromotion
        promotion={promotion}
        onConfirm={promover}
        onClose={() => setPromotion(null)}
      />
      <OtherPrepCourseNotice
        conflito={conflito}
        email={email.trim()}
        onClose={() => setConflito(null)}
      />
    </>
  );
}
