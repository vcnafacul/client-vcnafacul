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
import type { RepresentativeConflict } from "@/services/prepCourse/prepCourse/representative";

/**
 * A pessoa está ativa em outro cursinho, ou já o representa (tickets/075 03).
 * Só informa: acabou o "forçar".
 */
export function OtherPrepCourseNotice({
  conflito,
  email,
  onClose,
}: {
  conflito: RepresentativeConflict | null;
  email: string;
  onClose: () => void;
}) {
  // O popup ainda aparece enquanto fecha: sem isto a frase perderia os nomes.
  const ultimo = useRef({ conflito, email });
  if (conflito) ultimo.current = { conflito, email };
  const visivel = ultimo.current;
  const nome = visivel.conflito?.data.prepCourseName;
  const representa = visivel.conflito?.code === "REPRESENTS_ANOTHER_PREP_COURSE";
  return (
    <AlertDialog open={!!conflito} onOpenChange={(aberto) => !aberto && onClose()}>
      <AlertDialogContent className="max-w-[min(400px,calc(100vw-2rem))]">
        <AlertDialogHeader>
          <AlertDialogTitle>Não é possível convidar</AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            <strong className="text-foreground">{visivel.email}</strong>{" "}
            {representa
              ? "já representa outro cursinho"
              : "já está com o cadastro de colaborador ativo em outro cursinho"}
            {nome && (
              <>
                : <strong className="text-foreground">{nome}</strong>
              </>
            )}
            .{" "}
            {representa
              ? "Para representar este, precisa deixar o cargo lá antes."
              : "Para representar este, precisa sair de lá antes."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction>Entendi</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
