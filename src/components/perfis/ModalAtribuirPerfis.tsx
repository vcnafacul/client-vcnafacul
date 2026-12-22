import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PermissaoSwitch from "@/components/permissoes/PermissaoSwitch";
import { PermissionGroupResponse } from "@/dtos/roles/permission";
import { PermissionType } from "@/dtos/roles/permissionHierarchy";
import type { PerfilResumo } from "@/lib/perfis";
import { getRoleNew } from "@/services/roles/getRole";
import { useAuthStore } from "@/store/auth";
import { useEffect, useMemo, useState } from "react";

/** tickets/066 07a: no máximo isto de perfis por atribuição (D4). */
export const MAXIMO_DE_PERFIS = 5;

export interface ModalAtribuirPerfisProps {
  isOpen: boolean;
  handleClose: () => void;
  /** Os perfis que ESTE lado pode dar (cursinho ou plataforma — D6). */
  opcoes: PerfilResumo[];
  /** Todos os perfis da pessoa, dos dois lados. */
  perfisDaPessoa: PerfilResumo[];
  /** Como chamar os perfis do outro lado, só para leitura. */
  rotuloDoOutroLado: string;
  /**
   * Grava a lista DESTE lado. Lançar = erro da api (400/403), que o modal
   * mostra e deixa a pessoa corrigir.
   */
  onSalvar: (roleIds: string[]) => Promise<void>;
}

function PermissoesDoPerfil({ roleId }: { roleId: string }) {
  const {
    data: { token },
  } = useAuthStore();
  const [grupos, setGrupos] = useState<PermissionGroupResponse[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    getRoleNew(roleId, token)
      .then((g) => !cancelado && setGrupos(g))
      .catch((e: Error) => !cancelado && setErro(e.message));
    return () => {
      cancelado = true;
    };
  }, [roleId, token]);

  if (erro) return <p className="text-body text-destructive">{erro}</p>;
  if (!grupos)
    return <p className="text-body text-muted-foreground">Carregando...</p>;
  if (grupos.length === 0)
    return (
      <p className="text-body text-muted-foreground">
        Nenhuma permissão encontrada.
      </p>
    );
  return (
    <div className="flex flex-col gap-3">
      {grupos.map((g) => (
        <div key={g.key} className="flex flex-col gap-2">
          <span className="text-label font-medium text-foreground">
            {g.label}
          </span>
          <div className="flex flex-wrap gap-2">
            {g.permissions.map((n) => (
              <PermissaoSwitch
                key={n.key}
                label={n.label}
                checked={n.value}
                readonly
                type={n.type as PermissionType}
                mostrarTipo
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const porNome = (a: PerfilResumo, b: PerfilResumo) =>
  a.name.localeCompare(b.name, "pt-BR");

/**
 * Atribuir perfis com seleção múltipla (tickets/066 08a). Cada lado só mexe
 * no seu (D6): o modal oferece `opcoes`, e o que a pessoa tem do outro lado
 * aparece só para leitura.
 */
export function ModalAtribuirPerfis({
  isOpen,
  handleClose,
  opcoes,
  perfisDaPessoa,
  rotuloDoOutroLado,
  onSalvar,
}: ModalAtribuirPerfisProps) {
  const idsDasOpcoes = useMemo(() => new Set(opcoes.map((o) => o.id)), [opcoes]);
  const atuais = useMemo(
    () => perfisDaPessoa.filter((p) => idsDasOpcoes.has(p.id)).sort(porNome),
    [perfisDaPessoa, idsDasOpcoes],
  );
  const doOutroLado = useMemo(
    () => perfisDaPessoa.filter((p) => !idsDasOpcoes.has(p.id)).sort(porNome),
    [perfisDaPessoa, idsDasOpcoes],
  );

  const [editando, setEditando] = useState(false);
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // pela lista de ids: o array do pai pode ser outro a cada render
  const chaveDosAtuais = atuais.map((a) => a.id).join(",");
  useEffect(() => {
    if (isOpen) {
      setEditando(false);
      setMarcados(new Set(chaveDosAtuais ? chaveDosAtuais.split(",") : []));
      setErro(null);
    }
  }, [isOpen, chaveDosAtuais]);

  const ganha = opcoes.filter(
    (o) => marcados.has(o.id) && !atuais.some((a) => a.id === o.id),
  );
  const perde = atuais.filter((a) => !marcados.has(a.id));
  const mudou = ganha.length > 0 || perde.length > 0;
  const passou = marcados.size > MAXIMO_DE_PERFIS;

  const alternar = (id: string, marcar: boolean) => {
    setMarcados((atual) => {
      const novo = new Set(atual);
      if (marcar) novo.add(id);
      else novo.delete(id);
      return novo;
    });
  };

  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      // na ordem das opções, para a api receber uma lista estável
      await onSalvar(opcoes.filter((o) => marcados.has(o.id)).map((o) => o.id));
      setEditando(false);
    } catch (e) {
      setErro((e as Error).message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  const cancelar = () => {
    setMarcados(new Set(atuais.map((a) => a.id)));
    setErro(null);
    setEditando(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(aberto) => !aberto && handleClose()}>
      {/* R32: perfil em edição, clicar fora não fecha. */}
      <DialogContent size="lg" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Perfis do usuário</DialogTitle>
          <DialogDescription>
            Uma pessoa pode ter até {MAXIMO_DE_PERFIS} perfis. As permissões
            se somam.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-5">
          {doOutroLado.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-label font-medium text-foreground">
                {/* sem opções (lista não carregou) não dá para dizer de que lado é */}
                {opcoes.length ? rotuloDoOutroLado : "Outros perfis"}
              </span>
              <div className="flex flex-wrap gap-2">
                {doOutroLado.map((p) => (
                  <Badge key={p.id} variant="outline">
                    {p.name}
                  </Badge>
                ))}
              </div>
              <span className="text-caption text-muted-foreground">
                Só leitura: não muda aqui.
              </span>
            </div>
          )}

          {editando ? (
            <fieldset className="flex flex-col gap-1">
              <legend className="text-label font-medium text-foreground">
                Perfis ({marcados.size} de {MAXIMO_DE_PERFIS})
              </legend>
              {opcoes.length === 0 ? (
                <p className="text-body text-muted-foreground">
                  Nenhum perfil para atribuir.
                </p>
              ) : (
                [...opcoes].sort(porNome).map((o) => (
                  <Checkbox
                    key={o.id}
                    label={<span className="break-words">{o.name}</span>}
                    checked={marcados.has(o.id)}
                    onCheckedChange={(v) => alternar(o.id, v === true)}
                  />
                ))
              )}
              {passou && (
                <p className="text-body text-destructive">
                  No máximo {MAXIMO_DE_PERFIS} perfis.
                </p>
              )}
              {mudou && (
                <p className="text-caption text-muted-foreground">
                  {ganha.length > 0 &&
                    `Ganha: ${ganha.map((g) => g.name).join(", ")}`}
                  {ganha.length > 0 && perde.length > 0 && " · "}
                  {perde.length > 0 &&
                    `Perde: ${perde.map((p) => p.name).join(", ")}`}
                  {marcados.size === 0 && " — fica sem perfil (aluno)"}
                </p>
              )}
            </fieldset>
          ) : atuais.length === 0 ? (
            <p className="text-body text-muted-foreground">
              {doOutroLado.length
                ? "Nenhum perfil que você possa mudar aqui. Use Editar para dar um."
                : "Sem perfil: só as permissões de aluno. Use Editar para escolher."}
            </p>
          ) : (
            <Accordion type="multiple">
              {atuais.map((a) => (
                <AccordionItem key={a.id} value={a.id}>
                  <AccordionTrigger>{a.name}</AccordionTrigger>
                  <AccordionContent>
                    <PermissoesDoPerfil roleId={a.id} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}

          {erro && (
            <Alert variant="destructive" title="Não foi possível salvar">
              {erro}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          {editando ? (
            <>
              <Button variant="outline" onClick={cancelar} disabled={salvando}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                onClick={salvar}
                disabled={!mudou || passou || salvando}
              >
                {salvando ? "Salvando..." : "Salvar"}
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              onClick={() => setEditando(true)}
              disabled={opcoes.length === 0}
            >
              Editar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
