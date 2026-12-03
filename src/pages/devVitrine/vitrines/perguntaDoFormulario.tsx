import { AnswerTypeBadge } from "@/pages/partnerPrepForm";
import { ModalCreateQuestion } from "@/pages/partnerPrepForm/modals/modalCreateQuestion";
import { ModalShowQuestion } from "@/pages/partnerPrepForm/modals/modalShowQuestion";
import {
  AnswerCollectionType,
  AnswerType,
  NumberFormat,
  QuestionForm,
} from "@/types/partnerPrepForm/questionForm";
import { Vitrine } from "../tipos";

const renda = {
  _id: "q1",
  text: "Qual é a soma da renda de todas as pessoas da família?",
  helpText: "Some os salários, aposentadorias, pensões e benefícios.",
  answerType: AnswerType.Number,
  format: NumberFormat.Currency,
  collection: AnswerCollectionType.Single,
  active: true,
  order: 0,
} as QuestionForm;

/** Editor de perguntas do formulário: formato da pergunta de número (tickets/065-04b). */
export const vitrinePerguntaDoFormulario: Vitrine = {
  slug: "pergunta-do-formulario",
  titulo: "Formulário do cursinho: pergunta de número",
  arquivo: "src/pages/partnerPrepForm/modals/seletorDeFormato.tsx",
  estados: [
    {
      slug: "criar",
      titulo: "Criar questão (escolher Número para ver o formato)",
      render: () => (
        <ModalCreateQuestion
          isOpen
          handleClose={() => {}}
          sectionId="s1"
          onSuccess={() => {}}
          createFn={async () => renda}
        />
      ),
    },
    {
      slug: "ver-moeda",
      titulo: "Ver questão de moeda (formato travado até Editar)",
      render: () => (
        <ModalShowQuestion
          isOpen
          handleClose={() => {}}
          question={renda}
          onEdit={() => {}}
          updateFn={async () => {}}
        />
      ),
    },
    {
      slug: "tipos-na-lista",
      titulo: "Tipo da pergunta na lista",
      render: () => (
        <div className="flex flex-wrap gap-2 p-4">
          <AnswerTypeBadge answerType={AnswerType.Number} />
          <AnswerTypeBadge answerType={AnswerType.Number} format={NumberFormat.Decimal} />
          <AnswerTypeBadge answerType={AnswerType.Number} format={NumberFormat.Currency} />
          <AnswerTypeBadge answerType={AnswerType.Text} />
        </div>
      ),
    },
  ],
};
