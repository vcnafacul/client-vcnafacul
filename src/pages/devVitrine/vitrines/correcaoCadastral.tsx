import { Details } from "@/pages/partnerPrepInscritionStudentManager/modal/details";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import { Vitrine } from "../tipos";
import { DetalhesNoEstado, MenorSemResponsavel } from "./CorrecaoCadastralDemo";

/**
 * Modal de informações do estudante com a correção cadastral (tickets/068 05).
 * Edição e justificativa: abrir "leitura" e clicar no lápis / em Salvar.
 */
export const estudanteDaVitrine = {
  id: "s1",
  cadastrado_em: "2026-02-10T12:00:00.000Z",
  email: "maria.eduarda@email.com",
  cpf: "***.***.789-09",
  socioeconomic: [{ question: "Qual a renda da sua família?", answer: "Até 1 salário" }],
  nome: "Maria Eduarda",
  sobrenome: "de Albuquerque Figueiredo dos Santos",
  nome_social: "",
  usar_nome_social: false,
  data_nascimento: "1999-04-12T03:00:00.000Z", // meia-noite de SP, como a api grava
  genero: "Feminino",
  telefone_emergencia: "(16) 99999-0000",
  whatsapp: "(16) 98888-0000",
  CEP: "13560-000",
  rua: "Rua Episcopal",
  numero: 120,
  bairro: "Centro",
  cidade: "São Carlos",
  estado: "SP",
  nome_guardiao_legal: "",
  cpf_guardiao_legal: "",
  logs: [
    { id: "l1", createdAt: "2026-02-10T12:00:00.000Z", applicationStatus: "Em Análise", description: "Inscrição realizada" },
    { id: "l2", createdAt: "2026-03-01T12:00:00.000Z", applicationStatus: "Matriculado", description: "Matrícula confirmada" },
    { id: "l3", createdAt: "2026-04-02T15:30:00.000Z", applicationStatus: "Alteração Cadastral", description: "Estudante pediu a correção do sobrenome na secretaria" },
  ],
  alteracoes_cadastrais: [
    {
      data: "2026-04-02T15:30:00.000Z",
      por: "Carla Mendes",
      justificativa: "Estudante pediu a correção do sobrenome na secretaria",
      campos: {
        lastName: { antes: "de Albuquerque Figueredo", depois: "de Albuquerque Figueiredo dos Santos" },
        cpf: { antes: "***.***.111-22", depois: "***.***.789-09" },
      },
    },
  ],
} as unknown as XLSXStudentCourseFull;

const nada = () => {};

export const vitrineCorrecaoCadastral: Vitrine = {
  slug: "correcao-cadastral",
  titulo: "Informações do estudante — correção cadastral (068/05)",
  arquivo: "src/pages/partnerPrepInscritionStudentManager/modal/details.tsx",
  estados: [
    {
      slug: "leitura",
      titulo: "Leitura, com o lápis (Gerenciar Estudantes)",
      render: () => (
        <Details
          student={estudanteDaVitrine}
          handleClose={nada}
          disableDocuments
          edicao={{ podeEditar: true, onSalvo: nada }}
        />
      ),
    },
    {
      slug: "sem-permissao",
      titulo: "Só leitura (sem Gerenciar Estudantes)",
      render: () => (
        <Details
          student={estudanteDaVitrine}
          handleClose={nada}
          disableDocuments
          edicao={{ podeEditar: false, onSalvo: nada }}
        />
      ),
    },
    {
      slug: "edicao",
      titulo: "Edição (lápis clicado)",
      render: () => (
        <DetalhesNoEstado
          estudante={estudanteDaVitrine}
          passos={[{ clicar: "Corrigir dados cadastrais" }]}
        />
      ),
    },
    {
      slug: "justificativa",
      titulo: "Pedido de justificativa",
      render: () => (
        <DetalhesNoEstado
          estudante={estudanteDaVitrine}
          passos={[
            { clicar: "Corrigir dados cadastrais" },
            { digitar: "de Albuquerque Figueiredo dos Santos Lima", em: "Sobrenome" },
            { clicar: "Salvar" },
          ]}
        />
      ),
    },
    {
      slug: "justificativa-cpf",
      titulo: "Pedido de justificativa com CPF alterado",
      render: () => (
        <DetalhesNoEstado
          estudante={estudanteDaVitrine}
          passos={[
            { clicar: "Corrigir dados cadastrais" },
            { digitar: "529.982.247-25", em: "CPF" },
            { clicar: "Salvar" },
          ]}
        />
      ),
    },
    {
      slug: "logs",
      titulo: "Aba Logs com alteração cadastral",
      render: () => (
        <DetalhesNoEstado estudante={estudanteDaVitrine} passos={[{ aba: "Logs" }]} />
      ),
    },
    {
      slug: "menor-sem-responsavel",
      titulo: "Data nova torna menor sem responsável",
      render: () => <MenorSemResponsavel estudante={estudanteDaVitrine} />,
    },
  ],
};
