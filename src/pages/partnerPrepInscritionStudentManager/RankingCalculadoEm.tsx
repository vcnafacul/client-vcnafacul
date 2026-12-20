import { cn } from "@/lib/utils";
import { textoCalculadoEm } from "./textoCalculadoEm";

interface RankingCalculadoEmProps {
  calculadoEm?: string | null;
  className?: string;
}

/** Metadado do ranking: some quando ele nunca foi calculado. */
export function RankingCalculadoEm({ calculadoEm, className }: RankingCalculadoEmProps) {
  if (!calculadoEm) return null;
  return (
    <p className={cn("text-caption text-muted-foreground", className)}>
      {textoCalculadoEm(calculadoEm)}
    </p>
  );
}
