import { SeletorDeFuncoes } from "@/components/perfis/SeletorDeFuncoes";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { useRepresentativeRoles } from "./useRepresentativeRoles";

/** A escolha dos perfis, com carregando, erro e o aviso de perfil sem gestão. */
export function RepresentativeRolesField({
  lista,
  marcadas,
  onChange,
  titulo,
  idPrefixo,
  avisarSemGestao = false,
}: {
  lista: ReturnType<typeof useRepresentativeRoles>;
  marcadas: string[];
  onChange: (ids: string[]) => void;
  titulo: string;
  idPrefixo: string;
  /** É de quem vai representar: sem gestão, o cursinho não cria funções. */
  avisarSemGestao?: boolean;
}) {
  if (lista.erro) {
    return (
      <Alert
        variant="destructive"
        title="Não foi possível carregar os perfis"
        action={
          <Button type="button" size="sm" variant="outline" onClick={lista.carregar}>
            Tentar de novo
          </Button>
        }
      />
    );
  }
  if (!lista.roles) {
    return <p className="text-body text-muted-foreground">Carregando os perfis…</p>;
  }
  const semGestao =
    avisarSemGestao &&
    marcadas.length > 0 &&
    !lista.roles.some(
      (r) => marcadas.includes(r.id) && r.gerenciarPermissoesCursinho,
    );
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <SeletorDeFuncoes
        idPrefixo={idPrefixo}
        titulo={titulo}
        funcoes={lista.roles}
        marcadas={marcadas}
        onChange={onChange}
      />
      {semGestao && (
        <Alert variant="warning" title="Sem gestão de permissões">
          Com {marcadas.length === 1 ? "este perfil" : "estes perfis"}, quem
          representa não poderá criar funções nem dar permissões no cursinho.
        </Alert>
      )}
    </div>
  );
}
