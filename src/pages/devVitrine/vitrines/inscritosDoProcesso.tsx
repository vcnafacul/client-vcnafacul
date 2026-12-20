import { PartnerPrepInscritionStudentManager } from "@/pages/partnerPrepInscritionStudentManager";
import { Route, Routes } from "react-router-dom";
import { RotaFalsa } from "../fetchFalso";
import { Vitrine } from "../tipos";

/**
 * Tela de inscritos do processo seletivo (tickets/062, card 04): a data do
 * último cálculo do ranking acima da lista e no modal "Regras de Pontuação".
 * 8 inscritos; com ranking, os 2 últimos se inscreveram depois do cálculo.
 */
const NOMES = ["Ana", "João", "Maria Eduarda", "Pedro", "Larissa", "Kauã", "Ana Clara", "Luiz Fernando"];

const inscritos = NOMES.map((nome, i) => ({
  id: `inscrito-${i + 1}`,
  userId: `user-${i + 1}`,
  cadastrado_em: "2026-11-10T12:00:00Z",
  email: `${nome.split(" ")[0].toLowerCase()}${i + 1}@email.com`,
  cpf: "12345678900",
  rg: "123456789",
  uf: "SP",
  status: 0,
  telefone_emergencia: "16999990000",
  whatsapp: "16999990000",
  nome,
  sobrenome: "Silva Santos",
  nome_social: "",
  usar_nome_social: false,
  data_nascimento: "2008-05-10",
  telefone: "16999990000",
  bairro: "Centro",
  rua: "Rua A",
  numero: 10,
  complemento: "",
  CEP: "13560000",
  cidade: "São Carlos",
  estado: "SP",
  genero: "",
  isento: "Não",
  convocar: "Não",
  lista_de_espera: "Não",
  photo: "",
  socioeconomic: "[]",
  ultimo_email_convocacao: null,
  data_convocacao: null,
  data_limite_convocacao: null,
}));

const ranking = [3, 1, 6, 2, 5, 4].map((userIdx, i) => ({
  rank: i + 1,
  userId: `user-${userIdx}`,
  totalScore: 30 - i * 3,
}));

const regra = {
  _id: "regra-1",
  name: "Renda familiar",
  description: "Menor renda, mais pontos",
  type: "Score",
  strategy: "PerOption",
  question: { _id: "q1", text: "Qual a renda da sua família?" },
  config: { points: { "Até 1 SM": 10, "1 a 3 SM": 5 } },
  weight: 1,
  active: true,
  createdAt: "2026-11-01T12:00:00Z",
};

// Desligada pela chave "Ativa" (tickets/064, card 01): aparece esmaecida, com o selo "Inativa"
const regraInativa = {
  ...regra,
  _id: "regra-2",
  name: "Escola pública",
  description: "Quem estudou em escola pública ganha pontos",
  question: { _id: "q2", text: "Você estudou em escola pública?" },
  config: { points: { Sim: 10, Não: 0 } },
  active: false,
};

// Faixas com o limite de fora numa delas (tickets/064, card 02): "0 a 1500 (sem o 1500)"
const regraPorFaixa = {
  ...regra,
  _id: "regra-3",
  name: "Renda per capita",
  description: "Faixas de renda por pessoa",
  strategy: "NumericRange",
  question: { _id: "q3", text: "Qual a renda por pessoa da sua família?" },
  config: {
    ranges: [
      { min: 0, max: 1500, points: 10, includeMax: false },
      { min: 1500, max: null, points: 2 },
    ],
  },
};

// Pergunta numérica para o "Nova Regra" abrir as faixas
const secaoDoFormulario = {
  _id: "s1",
  name: "Socioeconômico",
  active: true,
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
  questions: [
    {
      _id: "q3",
      text: "Qual a renda por pessoa da sua família?",
      answerType: "Number",
      collection: "single",
      active: true,
      order: 1,
      createdAt: "2026-11-01T00:00:00Z",
      updatedAt: "2026-11-01T00:00:00Z",
    },
  ],
};

const rotas = (calculado: boolean): RotaFalsa[] => [
  { metodo: "PUT", caminho: /\/rule-form\/[^/]+$/, resposta: { atraso: 300, corpo: {} } },
  {
    metodo: "POST",
    caminho: /\/rule-set-form\/ranking$/,
    resposta: { atraso: 400, corpo: { rankings: ranking } },
  },
  { caminho: /\/inscription-course\/subscribers\/[^/]+$/, resposta: { corpo: inscritos } },
  {
    caminho: /\/inscription-course\/to-inscription\/[^/]+$/,
    resposta: {
      corpo: {
        prepCourseId: "c1",
        prepCourseName: "Cursinho Semear",
        inscription: {
          name: "Processo Seletivo 2027",
          email: "contato@semear.org",
          description: "Turmas de 2027",
          startDate: "2026-11-01T00:00:00Z",
          endDate: "2026-12-15T00:00:00Z",
          expectedOpening: 40,
          status: 1,
          isTest: false,
        },
      },
    },
  },
  {
    caminho: /\/rule-set-form\/by-inscription\/[^/]+$/,
    resposta: {
      corpo: {
        _id: "rs1",
        name: "RuleSet",
        form: { _id: "f1", name: "Form", inscriptionId: "insc-1", sections: [secaoDoFormulario] },
        scoringRules: [regra, regraInativa, regraPorFaixa],
        tieBreakerRules: [],
        lastRanking: calculado ? ranking : null,
        lastRankingAt: calculado ? "2026-11-29T18:42:00Z" : null,
        createdAt: "2026-11-01T12:00:00Z",
      },
    },
  },
];

// A tela lê o processo de useParams. O <Routes location> tem de começar pelo
// caminho que a rota da vitrine já casou; o id do processo vai no fim.
const tela = () => (
  <Routes location={`${window.location.pathname.replace(/\/$/, "")}/insc-1`}>
    <Route path=":inscriptionId" element={<PartnerPrepInscritionStudentManager />} />
  </Routes>
);

export const vitrineInscritosDoProcesso: Vitrine = {
  slug: "inscritos-do-processo",
  titulo: "Inscritos do processo seletivo",
  arquivo: "src/pages/partnerPrepInscritionStudentManager/index.tsx",
  estados: [
    { slug: "com-ranking", titulo: "Ranking calculado", rotas: rotas(true), render: tela },
    { slug: "sem-ranking", titulo: "Sem ranking", rotas: rotas(false), render: tela },
  ],
};
