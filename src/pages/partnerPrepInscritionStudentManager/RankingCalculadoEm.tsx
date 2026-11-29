import { textoCalculadoEm } from "./textoCalculadoEm";

interface RankingCalculadoEmProps {
  calculadoEm?: string | null;
  className?: string;
}

export function RankingCalculadoEm({ calculadoEm, className }: RankingCalculadoEmProps) {
  if (!calculadoEm) return null;
  return (
    <p className={className ?? "text-xs text-gray-500"}>
      {textoCalculadoEm(calculadoEm)}
    </p>
  );
}
