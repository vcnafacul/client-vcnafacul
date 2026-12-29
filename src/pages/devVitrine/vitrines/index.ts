import { Vitrine } from "../tipos";
import {
  vitrineAnulacaoNaProva,
  vitrineAvisoAnulada,
  vitrineAvisoDeRecalculo,
  vitrineCadernoComAnuladas,
  vitrineModalAnular,
  vitrineQuestaoAnuladaNoSimulado,
} from "./anulacao";
import { vitrineAbaClassificacao } from "./abaClassificacao";
import { vitrineChamada } from "./chamada";
import { vitrineAlertaEvasao } from "./alertaEvasao";
import { vitrineHistoricoDeChamadas } from "./historicoDeChamadas";
import { vitrineFiltroDoBanco } from "./filtroDoBanco";
import { vitrineMonitoramentoCabecalho } from "./monitoramento";
import { vitrineMonitoramentoSecoes } from "./monitoramentoSecoes";
import { vitrineUltimosProcessos } from "./ultimosProcessos";
import { vitrineIndicadoresAdmin } from "./indicadores";
import { vitrineColaboradores } from "./colaboradores";
import { vitrineMeuPerfil } from "./meuPerfil";
import { vitrineResultadoComAnulada } from "./resultadoComAnulada";
import { vitrineDemandaModal } from "./demandaModal";
import { vitrinePendenciasDaQuestao } from "./pendenciasDaQuestao";
import { vitrineContatosDoCursinho } from "./contatosDoCursinho";
import { vitrineCanaisDigitais } from "./canaisDigitais";
import { vitrineRankingCalculadoEm } from "./rankingCalculadoEm";
import { vitrineInscritosDoProcesso } from "./inscritosDoProcesso";
import { vitrineInscricaoCadastro } from "./inscricaoCadastro";
import { vitrinePerguntaDoFormulario } from "./perguntaDoFormulario";
import { vitrineCorrecaoCadastral } from "./correcaoCadastral";
import { vitrineLoginForm } from "./loginForm";
import { vitrinePaginaNaoEncontrada } from "./paginaNaoEncontrada";
import { vitrineFotoDeColaborador } from "./fotoDeColaborador";
import { vitrineDocxPreview } from "./docxPreview";
import { vitrineLocalizaMapa } from "./localizaMapa";
import { vitrineConviteColaborador } from "./conviteColaborador";
import { vitrineCriarCursinho } from "./criarCursinho";
import { vitrineDetalheDoCursinho } from "./detalheDoCursinho";
import { vitrineLeiturasDoUsuario } from "./leiturasDoUsuario";
import { vitrineDetalheDoColaborador } from "./detalheDoColaborador";
import { vitrineFiltroDosMatriculados } from "./filtroDosMatriculados";

/** Para pôr um componente na vitrine: criar o arquivo nesta pasta e listar aqui. */
export const vitrines: Vitrine[] = [
  vitrineChamada,
  vitrineAlertaEvasao,
  vitrineHistoricoDeChamadas,
  vitrineModalAnular,
  vitrineAnulacaoNaProva,
  vitrineAvisoAnulada,
  vitrineCadernoComAnuladas,
  vitrineQuestaoAnuladaNoSimulado,
  vitrineAvisoDeRecalculo,
  vitrineResultadoComAnulada,
  vitrineAbaClassificacao,
  vitrineFiltroDoBanco,
  vitrineMonitoramentoCabecalho,
  vitrineMonitoramentoSecoes,
  vitrineUltimosProcessos,
  vitrineIndicadoresAdmin,
  vitrineColaboradores,
  vitrineMeuPerfil,
  vitrineDemandaModal,
  vitrineContatosDoCursinho,
  vitrineCanaisDigitais,
  vitrinePendenciasDaQuestao,
  vitrineRankingCalculadoEm,
  vitrineInscritosDoProcesso,
  vitrineInscricaoCadastro,
  vitrinePerguntaDoFormulario,
  vitrineCorrecaoCadastral,
  vitrineLoginForm,
  vitrinePaginaNaoEncontrada,
  vitrineFotoDeColaborador,
  vitrineDocxPreview,
  vitrineLocalizaMapa,
  vitrineConviteColaborador,
  vitrineCriarCursinho,
  vitrineDetalheDoCursinho,
  vitrineDetalheDoColaborador,
  vitrineLeiturasDoUsuario,
  vitrineFiltroDosMatriculados,
];
