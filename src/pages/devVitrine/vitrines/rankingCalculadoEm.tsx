import { RankingCalculadoEm } from "@/pages/partnerPrepInscritionStudentManager/RankingCalculadoEm";
import { Vitrine } from "../tipos";

/** Data do último cálculo do ranking do processo seletivo (tickets/062, card 04). */
export const vitrineRankingCalculadoEm: Vitrine = {
  slug: "ranking-calculado-em",
  titulo: "Ranking calculado em",
  arquivo: "src/pages/partnerPrepInscritionStudentManager/RankingCalculadoEm.tsx",
  estados: [
    {
      slug: "calculado",
      titulo: "Com ranking calculado",
      render: () => <RankingCalculadoEm calculadoEm="2026-11-29T18:42:00Z" />,
    },
    {
      slug: "sem-ranking",
      titulo: "Sem ranking (não renderiza nada)",
      render: () => <RankingCalculadoEm calculadoEm={null} />,
    },
  ],
};
