import { useState } from "react";
import {
  AvisoAtivaEmOutro,
  type AtivaEmOutro,
} from "@/pages/managerCollaborator/modals/AvisoAtivaEmOutro";

/** Como na tela: o popup abre por cima do detalhe, depois de tentar ativar. */
export function ReativacaoRecusadaDemo({
  aviso,
  children,
}: {
  aviso: AtivaEmOutro;
  children: (ativar: () => Promise<boolean>) => React.ReactNode;
}) {
  const [aberto, setAberto] = useState<AtivaEmOutro | null>(null);
  return (
    <>
      {children(async () => {
        setAberto(aviso);
        return false;
      })}
      <AvisoAtivaEmOutro aviso={aberto} onClose={() => setAberto(null)} />
    </>
  );
}
