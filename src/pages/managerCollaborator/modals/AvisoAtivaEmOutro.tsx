import { useRef } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface AtivaEmOutro {
  nome: string;
  cursinho: string;
}

/**
 * Reativação recusada: a pessoa está ativa em outro cursinho (tickets/077 03).
 * Popup, e não toast: traz o que fazer, e o toast some em segundos.
 */
export function AvisoAtivaEmOutro({
  aviso,
  onClose,
}: {
  aviso: AtivaEmOutro | null;
  onClose: () => void;
}) {
  // O popup ainda aparece enquanto fecha: sem isto a frase perderia os nomes.
  const ultimo = useRef(aviso);
  if (aviso) ultimo.current = aviso;
  const visivel = aviso ?? ultimo.current;
  return (
    <AlertDialog open={!!aviso} onOpenChange={(aberto) => !aberto && onClose()}>
      <AlertDialogContent className="max-w-[min(400px,calc(100vw-2rem))]">
        <AlertDialogHeader>
          <AlertDialogTitle>Não é possível ativar</AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            <strong className="text-foreground">{visivel?.nome}</strong> já está
            com o cadastro de colaborador ativo em outro cursinho:{" "}
            <strong className="text-foreground">{visivel?.cursinho}</strong>. Para
            ativar aqui, a pessoa precisa sair de lá antes.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction>Entendi</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
