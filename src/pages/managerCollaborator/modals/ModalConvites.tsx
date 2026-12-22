import { SeletorDeFuncoes } from "@/components/perfis/SeletorDeFuncoes";
import { funcoesValidas } from "@/lib/perfis";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  cancelarConvite,
  criarConvite,
  funcoesDoConvite,
  listarConvites,
  reenviarConvite,
  trocarFuncaoDoConvite,
  type ConviteDoCursinho,
} from "@/services/prepCourse/conviteColaborador";
import { useAuthStore } from "@/store/auth";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Fragment, useCallback, useEffect, useState } from "react";
import { Check, CircleX, Pencil, Send, Undo2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { AVISO_REENVIAR, dataCurta, textoDaSituacao } from "./textosDosConvites";

const COR_DA_SITUACAO: Record<ConviteDoCursinho["situacao"], string> = {
  pendente: "bg-warning-muted text-foreground",
  aceito: "bg-success-muted text-foreground",
  expirado: "bg-muted text-muted-foreground",
  cancelado: "bg-destructive-muted text-destructive",
};

interface Funcao {
  id: string;
  name: string;
}

/**
 * Os convites do cursinho (card 06 de `convite-de-colaborador`) — para o admin
 * do cursinho e para quem gerencia colaboradores (corrigido 2026-09-24).
 *
 * ⚠️ As `funcoes` vêm do `role/atribuiveis`: quem não é admin não recebe as
 * funções de administração, e o servidor recusa a escalada de todo jeito.
 *
 * ⚠️ **Convidar já escolhendo a função** — o pedido do cursinho. A pessoa
 * aceita (ou se cadastra) e entra como colaboradora com ela.
 */
export function ModalConvites({
  isOpen,
  handleClose,
  funcoes,
}: {
  isOpen: boolean;
  handleClose: () => void;
  /** As funções do cursinho — as mesmas da tela de Colaboradores. */
  funcoes: Funcao[];
}) {
  const {
    data: { token },
  } = useAuthStore();

  const [convites, setConvites] = useState<ConviteDoCursinho[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [email, setEmail] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  /** tickets/066 08b: o convite pendente cujas funções estão sendo trocadas. */
  const [trocando, setTrocando] = useState<{ id: string; roleIds: string[] } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [confirmarCancelar, setConfirmarCancelar] = useState<string | null>(null);

  const carregar = useCallback(() => {
    setCarregando(true);
    listarConvites(token)
      .then(setConvites)
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setCarregando(false));
  }, [token]);

  useEffect(carregar, [carregar]);

  /*
    ⚠️ Toda ação mostra a mensagem do SERVIDOR na recusa — "Já existe um
    convite pendente... até 01/10", "já está vinculada a outro cursinho" —, e
    recarrega a lista no sucesso, em vez de remendar o estado local.
  */
  const agir = async (acao: () => Promise<unknown>, sucesso: string) => {
    try {
      await acao();
      toast.success(sucesso);
      carregar();
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    }
  };

  const convidar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!email.trim() || !funcoesValidas(roleIds)) return;
    setEnviando(true);
    const deu = await agir(
      () => criarConvite(token, email.trim(), roleIds),
      "Convite enviado!",
    );
    setEnviando(false);
    if (deu) {
      setEmail("");
      setRoleIds([]);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(aberto) => !aberto && handleClose()}>
      {/* tickets/059 D21: era max-w-[59rem] (944px), então `full`. R32: tem formulário, clicar fora não fecha. */}
      <DialogContent size="full" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Convites de colaborador</DialogTitle>
          <DialogDescription>
            Convide por email já escolhendo as funções (até 5). O convite vale
            7 dias.
          </DialogDescription>
        </DialogHeader>
        <DialogBody data-modal-convites className="flex flex-col gap-5">
        <form
          data-novo-convite
          onSubmit={convidar}
          className="flex flex-col gap-3 rounded-md border bg-page p-4"
        >
          <label className="flex flex-col gap-1 text-caption font-medium text-muted-foreground">
            Email
            <input
              data-email
              type="email"
              required
              placeholder="nome@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 rounded-md border bg-white px-3 text-body"
            />
          </label>
          <SeletorDeFuncoes
            idPrefixo="novo"
            funcoes={funcoes}
            marcadas={roleIds}
            onChange={setRoleIds}
          />
          <Button
            type="submit"
            className="h-10 sm:self-end"
            disabled={enviando || !email.trim() || !funcoesValidas(roleIds)}
          >
            {enviando ? "Enviando…" : "Convidar"}
          </Button>
        </form>

        {carregando ? (
          <p className="text-body text-muted-foreground">Carregando…</p>
        ) : convites.length === 0 ? (
          <p data-sem-convites className="py-6 text-center text-body text-muted-foreground">
            Nenhum convite enviado ainda.
          </p>
        ) : (
          <div
            // celular: o modal rola, sem rolagem dentro de rolagem (066/08b)
            className="shrink-0 overflow-x-auto sm:max-h-[50vh] sm:overflow-y-auto"
          >
            <table data-lista-convites className="w-full text-left text-body">
              <thead className="sticky top-0 z-10 bg-white text-caption uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">Convidado</th>
                  <th className="px-3 py-2 font-semibold">Funções</th>
                  <th className="px-3 py-2 font-semibold">Situação</th>
                  <th className="px-3 py-2 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {convites.map((c) => (
                  <Fragment key={c.id}>
                  <tr data-convite={c.id} className="border-t align-middle">
                    <td className="max-w-[18rem] px-3 py-3">
                      <p className="truncate font-medium text-foreground" title={c.email}>
                        {c.email}
                      </p>
                      <p className="truncate text-caption text-muted-foreground">
                        por {c.convidadoPor} · em {dataCurta(c.createdAt)}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <span data-funcoes-do-convite={c.id}>
                            {funcoesDoConvite(c).map((f) => f.nome).join(", ")}
                          </span>
                          {/* ⚠️ Função que quem está logado não pode dar (convite de
                              admin) não teria caixa no seletor: aí não edita aqui. */}
                          {c.situacao === "pendente" &&
                            funcoesDoConvite(c).every((f) =>
                              funcoes.some((x) => x.id === f.id),
                            ) && (
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Trocar as funções do convite de ${c.email}`}
                                data-editar-funcoes={c.id}
                                onClick={() =>
                                  setTrocando({
                                    id: c.id,
                                    roleIds: funcoesDoConvite(c).map((f) => f.id),
                                  })
                                }
                              >
                                <Pencil size="1em" />
                              </Button>
                            </TooltipTrigger><TooltipContent>Trocar as funções</TooltipContent></Tooltip></TooltipProvider>
                          )}
                        </div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        data-situacao
                        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-caption font-medium ${COR_DA_SITUACAO[c.situacao]}`}
                      >
                        {textoDaSituacao(c)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      {c.situacao === "pendente" &&
                        (confirmarCancelar === c.id ? (
                          <>
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Confirmar cancelamento"
                                className="text-destructive"
                                data-confirmar-cancelar={c.id}
                                onClick={async () => {
                                  setConfirmarCancelar(null);
                                  await agir(
                                    () => cancelarConvite(token, c.id),
                                    "Convite cancelado.",
                                  );
                                }}
                              >
                                <Check size="1em" />
                              </Button>
                            </TooltipTrigger><TooltipContent>Confirmar cancelamento</TooltipContent></Tooltip></TooltipProvider>
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Manter convite"
                                onClick={() => setConfirmarCancelar(null)}
                              >
                                <Undo2 size="1em" />
                              </Button>
                            </TooltipTrigger><TooltipContent>Manter convite</TooltipContent></Tooltip></TooltipProvider>
                          </>
                        ) : (
                          <>
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={AVISO_REENVIAR}
                                data-reenviar={c.id}
                                onClick={() =>
                                  agir(
                                    () => reenviarConvite(token, c.id),
                                    "Convite reenviado — o link anterior deixou de valer.",
                                  )
                                }
                              >
                                <Send size="1em" />
                              </Button>
                            </TooltipTrigger><TooltipContent>{AVISO_REENVIAR}</TooltipContent></Tooltip></TooltipProvider>
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Cancelar convite"
                                data-cancelar={c.id}
                                onClick={() => setConfirmarCancelar(c.id)}
                              >
                                <CircleX size="1em" />
                              </Button>
                            </TooltipTrigger><TooltipContent>Cancelar convite</TooltipContent></Tooltip></TooltipProvider>
                          </>
                        ))}
                    </td>
                  </tr>
                  {trocando?.id === c.id && c.situacao === "pendente" && (
                    // ⚠️ Linha inteira, e não dentro da célula: em 360px a célula
                    // corta os nomes e o Cancelar (tickets/066 08b).
                    <tr>
                      <td colSpan={4} className="px-3 pb-3">
                        <div data-trocar-funcao={c.id} className="sticky left-0 flex w-[calc(100vw-5rem)] max-w-xl flex-col gap-2 rounded-md border bg-page p-3">
                          <SeletorDeFuncoes
                            idPrefixo={c.id}
                            funcoes={funcoes}
                            marcadas={trocando.roleIds}
                            onChange={(ids) => setTrocando({ id: c.id, roleIds: ids })}
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              disabled={!funcoesValidas(trocando.roleIds)}
                              onClick={async () => {
                                const deu = await agir(
                                  () => trocarFuncaoDoConvite(token, c.id, trocando.roleIds),
                                  "Funções do convite alteradas.",
                                );
                                if (deu) setTrocando(null);
                              }}
                            >
                              Salvar
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setTrocando(null)}>
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
