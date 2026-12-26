import { useRef } from "react";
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
import { emFrase } from "@/lib/perfis";

export interface Promotion {
  userId: string;
  nome: string;
  /** `false`: está inativa neste cursinho, e volta a ficar ativa. */
  ativa: boolean;
  perfisAtuais: string[];
  perfisNovos: string[];
  /** Quem deixa o cargo, se houver. */
  antigo: { nome: string; perfis: string[] } | null;
}

/**
 * A pessoa já é colaboradora deste cursinho: a troca é na hora, sem convite
 * (tickets/075 03). Mostra o que muda para os dois antes de confirmar.
 */
export function ConfirmPromotion({
  promotion,
  onConfirm,
  onClose,
}: {
  promotion: Promotion | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  // O popup ainda aparece enquanto fecha: sem isto o texto sumiria antes.
  const ultimo = useRef(promotion);
  if (promotion) ultimo.current = promotion;
  const p = promotion ?? ultimo.current;
  return (
    <AlertDialog open={!!promotion} onOpenChange={(aberto) => !aberto && onClose()}>
      <AlertDialogContent className="max-w-[min(480px,calc(100vw-2rem))]">
        <AlertDialogHeader>
          <AlertDialogTitle>Já faz parte deste cursinho</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="flex flex-col gap-3 break-words">
              <p>
                A troca acontece na hora, sem convite e sem a pessoa precisar
                aceitar.
              </p>
              {p && (
                <ul className="flex list-disc flex-col gap-2 pl-5">
                  <li>
                    <strong className="text-foreground">{p.nome}</strong> passa a
                    representar o cursinho com{" "}
                    <strong className="text-foreground">{emFrase(p.perfisNovos)}</strong>
                    {p.perfisAtuais.length > 0 && (
                      <> (hoje: {emFrase(p.perfisAtuais)})</>
                    )}
                    .{!p.ativa && " O cadastro, hoje inativo, volta a ficar ativo."}
                  </li>
                  {p.antigo && (
                    <li>
                      <strong className="text-foreground">{p.antigo.nome}</strong>{" "}
                      deixa o cargo e continua no cursinho com{" "}
                      <strong className="text-foreground">
                        {emFrase(p.antigo.perfis)}
                      </strong>
                      .
                    </li>
                  )}
                </ul>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            Tornar representante
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
