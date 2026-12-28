import { PartnerPrepInscriptionStep1 } from "@/pages/partnerPrepInscription/steps/partnerPrepInscriptionStep1";
import { PartnerPrepInscriptionStepForm } from "@/pages/partnerPrepInscription/steps/partnerPrepInscriptionStepForm";
import {
  AnswerCollectionType,
  AnswerType,
  NumberFormat,
  QuestionForm,
} from "@/types/partnerPrepForm/questionForm";
import { SectionForm } from "@/types/partnerPrepForm/sectionForm";
import { PartnerPrepInscriptionStepLogin } from "@/pages/partnerPrepInscription/steps/partnerPrepInscriptionStepLogin";
import { PartnerPrepInscriptionStepRegister } from "@/pages/partnerPrepInscription/steps/partnerPrepInscriptionStepRegister";
import Step2 from "@/components/organisms/registerForm/setps/step2";
import type { UserRegister } from "@/types/user/userRegister";
import { Vitrine } from "../tipos";

const perguntaDaVitrine = (
  id: string,
  text: string,
  answerType: AnswerType,
  helpText?: string,
  extra: Partial<QuestionForm> = {},
): QuestionForm =>
  ({
    _id: id,
    text,
    helpText,
    answerType,
    collection: AnswerCollectionType.Single,
    active: true,
    order: 0,
    ...extra,
  }) as QuestionForm;

const secaoComAjuda = {
  _id: "s1",
  name: "Renda e moradia",
  questions: [
    perguntaDaVitrine(
      "renda",
      "Qual é o valor aproximado da soma da renda de todas as pessoas da família (em reais)?",
      AnswerType.Text,
      "Some os salários, aposentadorias, pensões e benefícios de todos que moram com você. Informe o valor em reais, não em salários mínimos.",
    ),
    perguntaDaVitrine("pessoas", "Quantas pessoas moram na sua casa?", AnswerType.Number, "Conte você também."),
    perguntaDaVitrine("publica", "Estudou em escola pública?", AnswerType.Boolean, "Vale o ensino médio inteiro."),
    perguntaDaVitrine("moradia", "Sua casa é", AnswerType.Options, "Escolha a que mais se aproxima.", {
      options: ["Própria", "Alugada", "Cedida"],
    }),
    perguntaDaVitrine("beneficios", "Recebe algum benefício?", AnswerType.Options, "Marque todos os que a família recebe.", {
      options: ["Bolsa Família", "BPC", "Não possuo"],
      collection: AnswerCollectionType.Multiple,
    }),
    perguntaDaVitrine("sem-ajuda", "Bairro onde mora", AnswerType.Text),
  ],
} as unknown as SectionForm;

const secaoComFormatos = {
  _id: "s2",
  name: "Renda",
  questions: [
    perguntaDaVitrine(
      "renda",
      "Qual é a soma da renda de todas as pessoas da família?",
      AnswerType.Number,
      "Some os salários, aposentadorias, pensões e benefícios de todos que moram com você.",
      { format: NumberFormat.Currency },
    ),
    perguntaDaVitrine("aluguel", "Quanto a família paga de aluguel?", AnswerType.Number, undefined, {
      format: NumberFormat.Currency,
    }),
    perguntaDaVitrine("media", "Qual foi a sua média no último ano?", AnswerType.Number, "Use vírgula. Ex.: 7,5", {
      format: NumberFormat.Decimal,
    }),
    perguntaDaVitrine("pessoas", "Quantas pessoas moram na sua casa?", AnswerType.Number, "Conte você também."),
  ],
} as unknown as SectionForm;

/** Entrada da inscrição sem login: cadastro com "Já tem cadastro? Entrar" (tickets/065, card 01). */
export const vitrineInscricaoCadastro: Vitrine = {
  slug: "inscricao-cadastro",
  titulo: "Inscrição: cadastro e login",
  arquivo: "src/pages/partnerPrepInscription/steps/partnerPrepInscriptionStepRegister.tsx",
  estados: [
    {
      slug: "cadastro",
      titulo: "Cadastro (primeira tela de quem não está logado)",
      render: () => (
        <PartnerPrepInscriptionStepRegister inscriptionId="insc-1" aoEntrar={() => {}} />
      ),
    },
    {
      slug: "cadastro-dados",
      titulo: "Cadastro, 2º passo: apelido, 14 anos e termos (tickets/073)",
      render: () => (
        <div className="mx-auto w-11/12 sm:w-[500px]">
          <Step2
            dataUser={{ email: "ana@x.com" } as UserRegister}
            next={() => {}}
            back={() => {}}
            onRegister={() => Promise.resolve()}
          />
        </div>
      ),
    },
    {
      slug: "cadastro-convite",
      titulo: "Cadastro pelo convite, 2º passo: também os dados do colaborador (tickets/073)",
      render: () => (
        <div className="mx-auto w-11/12 sm:w-[500px]">
          <Step2
            dataUser={{ email: "ana@x.com" } as UserRegister}
            next={() => {}}
            back={() => {}}
            pedeDadosDoColaborador
            onRegister={() => Promise.resolve()}
          />
        </div>
      ),
    },
    {
      slug: "passo-1",
      titulo: "Passo 1: dados pessoais (telefone de emergência opcional, tickets/065-03)",
      render: () => (
        <div className="mx-auto w-11/12 sm:w-[500px]">
          <PartnerPrepInscriptionStep1
            description="Informações Pessoais"
            updateData={() => {}}
            currentData={{ email: "ana@x.com", socialName: "" }}
          />
        </div>
      ),
    },
    {
      slug: "formulario-com-ajuda",
      titulo: "Formulário: texto de ajuda em cada tipo de pergunta (tickets/065-04a)",
      render: () => (
        <div className="mx-auto w-11/12 sm:w-[500px]">
          <PartnerPrepInscriptionStepForm
            section={secaoComAjuda}
            allAnswers={{}}
            isFirstSection={false}
            isLastSection={false}
            onAdvance={() => {}}
            onBack={() => {}}
          />
        </div>
      ),
    },
    {
      slug: "formulario-formato-do-numero",
      titulo: "Formulário: moeda, decimal e inteiro, com aviso de valor baixo (tickets/065-04b)",
      render: () => (
        <div className="mx-auto w-11/12 sm:w-[500px]">
          <PartnerPrepInscriptionStepForm
            section={secaoComFormatos}
            allAnswers={{ renda: 2, aluguel: 1234.56, media: 7.5 }}
            isFirstSection={false}
            isLastSection={false}
            onAdvance={() => {}}
            onBack={() => {}}
          />
        </div>
      ),
    },
    {
      slug: "login",
      titulo: "Login (depois de \"Já tem cadastro? Entrar\")",
      render: () => <PartnerPrepInscriptionStepLogin setStepCurrently={() => {}} />,
    },
  ],
};
