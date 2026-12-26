import { Checkbox } from "@/components/ui/checkbox";
import { MAXIMO_DE_PERFIS, type PerfilResumo } from "@/lib/perfis";

/**
 * Escolher várias funções (tickets/066 08b) — o convite. Caixas de seleção em
 * ordem de nome, com o contador "n de 5"; quem usa decide o que fazer com
 * nenhuma marcada (o convite exige pelo menos 1).
 */
export function SeletorDeFuncoes({
  funcoes,
  marcadas,
  onChange,
  idPrefixo,
  titulo = "Funções",
}: {
  funcoes: PerfilResumo[];
  marcadas: string[];
  onChange: (ids: string[]) => void;
  /** Para os testes acharem a lista certa quando há mais de uma na tela. */
  idPrefixo?: string;
  /** Quando há mais de um seletor na tela, de quem são as funções. */
  titulo?: string;
}) {
  const alternar = (id: string, marcar: boolean) =>
    onChange(
      marcar ? [...marcadas, id] : marcadas.filter((m) => m !== id),
    );
  const passou = marcadas.length > MAXIMO_DE_PERFIS;
  return (
    <fieldset data-seletor-funcoes={idPrefixo} className="flex min-w-0 flex-col gap-1">
      <legend className="text-caption font-medium text-muted-foreground">
        {titulo} ({marcadas.length} de {MAXIMO_DE_PERFIS})
      </legend>
      {funcoes.length === 0 ? (
        <p className="text-body text-muted-foreground">
          Nenhuma função para escolher.
        </p>
      ) : (
        <div className="grid max-h-48 gap-x-4 overflow-y-auto sm:grid-cols-2">
          {[...funcoes]
            .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
            .map((f) => (
              <Checkbox
                key={f.id}
                label={<span className="break-words">{f.name}</span>}
                checked={marcadas.includes(f.id)}
                onCheckedChange={(v) => alternar(f.id, v === true)}
              />
            ))}
        </div>
      )}
      {passou && (
        <p className="text-body text-destructive">
          No máximo {MAXIMO_DE_PERFIS} funções.
        </p>
      )}
    </fieldset>
  );
}
