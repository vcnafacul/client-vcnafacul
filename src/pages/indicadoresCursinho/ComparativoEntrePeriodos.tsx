import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/pages/dashboard/components/ChartTooltip";
import { EmptyState, Panel } from "@/pages/dashboard/components/Panel";
import { Segmented } from "@/pages/dashboard/components/Segmented";
import { chartColors } from "@/pages/dashboard/theme";
import {
  contagem,
  type IndicadoresDeTodos,
  type Metricas,
} from "@/services/indicadores";
import { evasao, frequencia } from "./formato";
import { anoDoPeriodo, nomeComAno } from "./rotuloDoPeriodo";
import { hojeEmSaoPaulo, situacaoDoPeriodo } from "./turmasDaVisao";

/** Período encerrado: a barra fica mais clara, na mesma cor (tickets/070). */
const OPACIDADE_ENCERRADO = 0.45;

type Barra = {
  nome: string;
  ano: string | null;
  /** Nome com o ano, para o tooltip. */
  titulo: string;
  emAndamento: boolean;
  encerrado: boolean;
  valor: number | null;
};

/** Eixo em duas linhas: o nome (cortado) e o ano embaixo, que nunca é cortado. */
function TickDoPeriodo({
  x,
  y,
  payload,
  barras,
}: {
  x?: number;
  y?: number;
  payload?: { index: number };
  barras: Barra[];
}) {
  const b = payload ? barras[payload.index] : undefined;
  if (!b) return null;
  const nome = b.nome.length > 14 ? `${b.nome.slice(0, 13)}…` : b.nome;
  return (
    <text x={x} y={y} textAnchor="middle" fill={chartColors.axis} fontSize={12}>
      <tspan x={x} dy="0.71em">
        {nome}
      </tspan>
      {b.ano && (
        <tspan x={x} dy="1.2em">
          {b.ano}
        </tspan>
      )}
    </text>
  );
}

interface Medida {
  chave: string;
  rotulo: string;
  legenda: string;
  porcentagem?: boolean;
  valor: (m: Metricas) => number | null;
}

const MEDIDAS: Medida[] = [
  {
    chave: "alunos",
    rotulo: "Alunos",
    legenda: "alunos no período",
    valor: (m) => contagem(m, "alunos"),
  },
  {
    chave: "evasao",
    rotulo: "Evasão",
    legenda: "de evasão",
    porcentagem: true,
    valor: (m) => evasao(m),
  },
  {
    chave: "frequencia",
    rotulo: "Frequência",
    legenda: "de frequência média",
    porcentagem: true,
    valor: (m) =>
      contagem(m, "aulasRegistradas") === 0 ? null : frequencia(m),
  },
];

/**
 * tickets/046, D3 — na visão de todos os períodos, uma barra por período no
 * lugar da série semanal (somar anos diferentes não diria nada).
 */
export function ComparativoEntrePeriodos({
  comparativo,
}: {
  comparativo: IndicadoresDeTodos["comparativo"];
}) {
  const [chave, setChave] = useState(MEDIDAS[0].chave);
  const medida = MEDIDAS.find((m) => m.chave === chave) ?? MEDIDAS[0];
  const hoje = hojeEmSaoPaulo();
  const barras: Barra[] = comparativo.map((p) => ({
    nome: p.nome,
    ano: anoDoPeriodo(p.nome, p.inicio, p.fim),
    titulo: nomeComAno(p.nome, p.inicio, p.fim),
    emAndamento: p.emAndamento,
    // futuro não desbota: só quem já passou do fim (e a api não diz que está em andamento)
    encerrado: !p.emAndamento && situacaoDoPeriodo(p, hoje) === "vencido",
    valor: medida.valor(p.metricas),
  }));
  const temEncerrado = barras.some((b) => b.encerrado);
  const comAno = barras.some((b) => b.ano);
  const fmt = (v: number) =>
    medida.porcentagem ? `${v.toLocaleString("pt-BR")}%` : String(v);

  return (
    <Panel
      title="Comparativo entre períodos"
      subtitle="Uma barra por período letivo"
      action={
        <Segmented
          label="Indicador do gráfico"
          options={MEDIDAS.map((m) => ({ value: m.chave, label: m.rotulo }))}
          value={chave}
          onChange={setChave}
        />
      }
    >
      {comparativo.length === 0 ? (
        <EmptyState>Nenhum período letivo cadastrado.</EmptyState>
      ) : (
        <>
          <div className={comAno ? "h-[256px] w-full" : "h-[240px] w-full"}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barras}
                margin={{ top: 8, right: 8, left: -16, bottom: comAno ? 8 : 0 }}
              >
                <CartesianGrid vertical={false} stroke={chartColors.grid} />
                <XAxis
                  dataKey="nome"
                  tickLine={false}
                  axisLine={false}
                  tick={<TickDoPeriodo barras={barras} />}
                  tickMargin={8}
                  interval={0}
                  height={comAno ? 44 : 30}
                />
                <YAxis
                  allowDecimals={false}
                  tickFormatter={(v) => fmt(v)}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: chartColors.axis, fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: chartColors.grid, opacity: 0.4 }}
                  content={({ active, payload }) => {
                    const b = payload?.[0]?.payload as
                      | Barra
                      | undefined;
                    if (!active || !b) return null;
                    return (
                      <ChartTooltip
                        title={
                          b.titulo +
                          (b.emAndamento ? " · em andamento" : "") +
                          (b.encerrado ? " · encerrado" : "")
                        }
                      >
                        {b.valor === null ? (
                          "sem dados"
                        ) : (
                          <>
                            <strong className="tabular-nums lining-nums">
                              {fmt(b.valor)}
                            </strong>{" "}
                            {medida.legenda}
                          </>
                        )}
                      </ChartTooltip>
                    );
                  }}
                />
                <Bar
                  dataKey="valor"
                  fill={chartColors.primary}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={56}
                  isAnimationActive={false}
                >
                  {barras.map((b, i) => (
                    <Cell
                      key={i}
                      fillOpacity={b.encerrado ? OPACIDADE_ENCERRADO : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {temEncerrado && (
            <p className="mt-2 text-caption text-muted-foreground">
              Barras mais claras: períodos encerrados.
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
