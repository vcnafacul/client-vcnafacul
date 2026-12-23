import { SearchX } from "lucide-react";
import { Link } from "react-router-dom";
import BaseTemplate from "@/components/templates/baseTemplate";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/data-state";
import { DASH, HOME_PATH } from "@/routes/path";
import { useAuthStore } from "@/store/auth";

export const DICA_PADRAO =
  "O endereço pode estar errado ou a página não existe mais.";

interface ConteudoProps {
  /** Por quê não achou; a página do cursinho tem a dela. */
  dica?: string;
  logado: boolean;
}

/** O miolo da 404, sem o cabeçalho do site (a vitrine mostra só ele). */
export function ConteudoNaoEncontrado({ dica = DICA_PADRAO, logado }: ConteudoProps) {
  return (
    <EmptyState
      icon={SearchX}
      titleAs="h1"
      title="Página não encontrada"
      hint={dica}
      className="mx-auto max-w-xl gap-3 py-24"
      action={
        <>
          <Button asChild variant={logado ? "outline" : "primary"}>
            <Link to={HOME_PATH}>Ir para a página inicial</Link>
          </Button>
          {logado && (
            <Button asChild>
              <Link to={DASH}>Ir para o painel</Link>
            </Button>
          )}
        </>
      }
    />
  );
}

/** 404: endereço que não existe mostra esta página, sem trocar a URL (tickets/070). */
export default function PaginaNaoEncontrada({ dica }: { dica?: string }) {
  const token = useAuthStore((s) => s.data.token);
  return (
    <BaseTemplate solid position="relative">
      <ConteudoNaoEncontrado dica={dica} logado={!!token} />
    </BaseTemplate>
  );
}
