import { AlertDialogUI } from "@/components/atoms/alertDialogUI";
import { InputFactory } from "@/components/organisms/inputFactory";
import { useModals } from "@/hooks/useModal";
import { ComplexCondition } from "@/types/partnerPrepForm/condition";
import { avaliarCondicao } from "../avaliarCondicao";
import { respostasIniciais } from "../respostasIniciais";
import { textoDeAjuda } from "../textoDeAjuda";
import {
  avisoDaMoeda,
  decimalDigitado,
  decimalParaNumero,
  formatarDecimal,
  formatarMoeda,
  moedaDigitada,
} from "../numeroFormatado";
import { SectionForm } from "@/types/partnerPrepForm/sectionForm";
import {
  AnswerCollectionType,
  AnswerType,
  NumberFormat,
  QuestionForm,
} from "@/types/partnerPrepForm/questionForm";
import { AlertDialogTrigger } from "@radix-ui/react-alert-dialog";
import { useCallback, useEffect, useState } from "react";
import ConfirmSubscription from "../modals/confirmSubscription";
import Text from "@/components/atoms/text";

interface PartnerPrepInscriptionStepFormProps {
  section: SectionForm;
  allAnswers: Record<string, unknown>;
  isLastSection: boolean;
  isFirstSection: boolean;
  onAdvance: (sectionAnswers: Record<string, unknown>) => void;
  onBack: () => void;
}

// Função helper para determinar o className baseado no tamanho do texto
const getInputClassByTextLength = (textLength: number): string => {
  if (textLength <= 50) {
    return ""; // Altura padrão
  } else if (textLength <= 80) {
    return "h-20 pt-[48px]"; // Texto médio
  } else if (textLength <= 120) {
    return "h-24 pt-[52px]"; // Texto longo
  } else if (textLength <= 160) {
    return "h-28 pt-[56px]"; // Texto muito longo
  } else {
    return "h-[130px] pt-[96px]"; // Texto extra longo
  }
};

/** O id do texto de ajuda da pergunta, para o `aria-describedby` do campo. */
const idDaAjuda = (question: QuestionForm): string | undefined =>
  textoDeAjuda(question.helpText) ? `${question._id}-ajuda` : undefined;

/**
 * O texto de ajuda, logo abaixo do campo (tickets/065-04a). Antes só existia
 * como placeholder: sumia ao digitar e não aparecia em opções nem em sim/não.
 * ⚠️ `-mt-2`/`mt-1`: o campo reserva 16px embaixo, onde o erro (absoluto) aparece.
 */
const AjudaDaPergunta = ({
  question,
  comErro,
  aviso,
}: {
  question: QuestionForm;
  comErro: boolean;
  /** Aviso que não bloqueia (ex.: renda suspeita de engano, 065-04b). */
  aviso?: string | null;
}) => {
  const texto = textoDeAjuda(question.helpText);
  if (!texto && !aviso) return null;
  return (
    <div
      className={`${comErro ? "mt-1" : "-mt-2"} mb-4 px-2 flex flex-col gap-1 text-sm`}
    >
      {aviso && (
        <p role="status" className="font-semibold text-orange">
          {aviso}
        </p>
      )}
      {texto && (
        <p id={`${question._id}-ajuda`} className="text-grey whitespace-pre-line">
          {texto}
        </p>
      )}
    </div>
  );
};

// Componente de Skeleton Loader
const FormSkeleton = ({ section }: { section: SectionForm }) => {
  const visibleQuestionsCount = section.questions.length;

  return (
    <div className="w-full flex flex-col gap-4 md:gap-2 mt-8 mb-16 animate-pulse">
      {Array.from({ length: Math.max(visibleQuestionsCount, 4) }).map(
        (_, index) => {
          const skeletonType = index % 5;

          return (
            <div key={index} className="flex flex-col gap-2">
              {/* Label skeleton */}
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>

              {/* Input skeleton baseado no tipo */}
              {skeletonType === 0 && (
                // Text input
                <div className="h-16 bg-gray-200 rounded"></div>
              )}
              {skeletonType === 1 && (
                // Select input
                <div className="h-16 bg-gray-200 rounded flex items-center px-3">
                  <div className="h-4 bg-gray-300 rounded w-1/2"></div>
                  <div className="ml-auto h-4 w-4 bg-gray-300 rounded"></div>
                </div>
              )}
              {skeletonType === 2 && (
                // Checkbox input
                <div className="flex gap-2 items-center">
                  <div className="h-4 w-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              )}
              {skeletonType === 3 && (
                // Number input
                <div className="h-16 bg-gray-200 rounded"></div>
              )}
              {skeletonType === 4 && (
                // Multiple checkbox input
                <div className="space-y-2">
                  <div className="flex gap-2 items-center">
                    <div className="h-4 w-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <div className="h-4 w-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  </div>
                </div>
              )}
            </div>
          );
        }
      )}

      {/* Botões skeleton */}
      <div className="flex flex-col sm:flex-row gap-4 mt-8">
        <div className="h-12 bg-gray-200 rounded-md flex-1"></div>
        <div className="h-12 bg-gray-200 rounded-md flex-1"></div>
      </div>
    </div>
  );
};

const QuestionText = ({
  question,
  handleChange,
  error,
  value,
}: {
  question: QuestionForm;
  handleChange: (id: string, value: string) => void;
  error?: string;
  value?: string;
}) => {
  return (
    <InputFactory
      id={question._id}
      label={question.text}
      placeholder="Sua resposta..."
      aria-describedby={idDaAjuda(question)}
      type="text"
      error={error ? { message: error } : undefined}
      value={value}
      className={getInputClassByTextLength(question.text.length)}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onChange={(e: any) => handleChange(question._id, e.target.value)}
    />
  );
};

const QuestionBoolean = ({
  question,
  handleChange,
  error,
  value,
}: {
  question: QuestionForm;
  handleChange: (id: string, value: boolean) => void;
  error?: string;
  value?: boolean;
}) => {
  // Converter boolean para string para o select
  const selectValue =
    value === true ? "Sim" : value === false ? "Não" : undefined;

  return (
    <InputFactory
      id={question._id}
      label={question.text}
      type="select"
      options={[
        { label: "Sim", value: "Sim" },
        { label: "Não", value: "Não" },
      ]}
      placeholder="Selecione"
      error={error ? { message: error } : undefined}
      value={selectValue}
      className={getInputClassByTextLength(question.text.length)}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onChange={(e: any) => {
        // Converter string para boolean
        const boolValue = e.value === "Sim";
        handleChange(question._id, boolValue);
      }}
    />
  );
};

const QuestionOptions = ({
  question,
  handleChange,
  error,
  value,
}: {
  question: QuestionForm;
  handleChange: (id: string, value: string) => void;
  error?: string;
  value?: string;
}) => {
  return (
    <InputFactory
      id={question._id}
      label={question.text}
      type="select"
      options={question.options?.map((option) => ({
        label: option,
        value: option,
      }))}
      error={error ? { message: error } : undefined}
      value={value}
      className={getInputClassByTextLength(question.text.length)}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onChange={(e: any) => handleChange(question._id, e.value)}
    />
  );
};

const QuestionOptionsMultiple = ({
  question,
  handleChange,
  error,
}: {
  question: QuestionForm;
  handleChange: (id: string, value: string[]) => void;
  error?: string;
}) => {
  return (
    <InputFactory
      id={question._id}
      label={question.text}
      type="checkbox"
      checkboxs={question.options || []}
      propCleanRest="Não possuo"
      error={error ? { message: error } : undefined}
      onCheckedChange={(value: string[]) => {
        handleChange(question._id, value);
      }}
      isCheckbox
    />
  );
};

interface QuestionNumberProps {
  question: QuestionForm;
  handleChange: (id: string, value: number | "") => void;
  error?: string;
  value?: number | "";
}

/** Moeda: `R$ 1.234,56`, digitada da direita para a esquerda (065-04b). */
const QuestionMoeda = ({
  question,
  handleChange,
  error,
  value,
}: QuestionNumberProps) => {
  const atual = typeof value === "number" ? value : "";
  return (
    <InputFactory
      id={question._id}
      label={question.text}
      placeholder="R$ 0,00"
      aria-describedby={idDaAjuda(question)}
      type="text"
      inputMode="numeric"
      error={error ? { message: error } : undefined}
      value={atual === "" ? "" : formatarMoeda(atual)}
      className={getInputClassByTextLength(question.text.length)}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onChange={(e: any) =>
        handleChange(question._id, moedaDigitada(e.target.value, atual))
      }
    />
  );
};

/** Decimal: vírgula e até 2 casas (065-04b). */
const QuestionDecimal = ({
  question,
  handleChange,
  error,
  value,
}: QuestionNumberProps) => {
  // O texto é do campo ("7," ainda não é número); a resposta é o número.
  const [texto, setTexto] = useState(() =>
    typeof value === "number" ? formatarDecimal(value) : "",
  );
  return (
    <InputFactory
      id={question._id}
      label={question.text}
      placeholder="Ex.: 7,5"
      aria-describedby={idDaAjuda(question)}
      type="text"
      inputMode="decimal"
      error={error ? { message: error } : undefined}
      value={texto}
      className={getInputClassByTextLength(question.text.length)}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onChange={(e: any) => {
        const aceito = decimalDigitado(e.target.value);
        if (aceito === null) return;
        setTexto(aceito);
        handleChange(question._id, decimalParaNumero(aceito));
      }}
    />
  );
};

const QuestionNumber = (props: QuestionNumberProps) => {
  const { question, handleChange, error, value } = props;
  if (question.format === NumberFormat.Currency) return <QuestionMoeda {...props} />;
  if (question.format === NumberFormat.Decimal) return <QuestionDecimal {...props} />;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleNumberChange = (e: any) => {
    const inputValue = e.target.value;

    // Permitir campo vazio para que o usuário possa apagar
    if (inputValue === "") {
      handleChange(question._id, "");
      return;
    }

    // Converter para número e validar
    const numValue = Number(inputValue);

    // Aceitar apenas números inteiros e positivos (>= 0)
    if (!isNaN(numValue) && numValue >= 0 && Number.isInteger(numValue)) {
      handleChange(question._id, numValue);
    }
  };

  return (
    <InputFactory
      id={question._id}
      label={question.text}
      placeholder="Digite um número..."
      aria-describedby={idDaAjuda(question)}
      type="number"
      min={0}
      step={1}
      error={error ? { message: error } : undefined}
      value={value}
      className={getInputClassByTextLength(question.text.length)}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onChange={handleNumberChange}
    />
  );
};

export function PartnerPrepInscriptionStepForm({
  section,
  allAnswers,
  isLastSection,
  isFirstSection,
  onAdvance,
  onBack,
}: PartnerPrepInscriptionStepFormProps) {
  // Local answers for THIS section, pre-populated from allAnswers
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const modals = useModals(["modalConfirmSubscription"]);

  // Merge allAnswers (previous sections) with local answers for condition evaluation
  const mergedAnswers = { ...allAnswers, ...answers };

  // Initialize answers for this section (restore from allAnswers)
  useEffect(() => {
    // Sem "Não" padrão no Sim/Não (card 29): só o que já foi respondido.
    setAnswers(respostasIniciais(section, allAnswers));
    setErrors({});

    const timer = setTimeout(() => {
      setIsInitializing(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [section, allAnswers]);

  const handleChange = (id: string, value: unknown) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) {
      setErrors((prev) => ({ ...prev, [id]: "" }));
    }
  };

  // Evaluate basic conditions using merged answers (cross-section support)
  // Avaliação compartilhada com o ms de formulários (card 19).
  const evaluateCondition = useCallback(
    (condition?: ComplexCondition): boolean =>
      avaliarCondicao(condition, mergedAnswers),
    [mergedAnswers]
  );

  // Validate only questions in THIS section
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    let hasErrors = false;

    section.questions.forEach((question) => {
      if (evaluateCondition(question.conditions)) {
        const answer = answers[question._id];

        if (answer === undefined || answer === null || answer === "") {
          newErrors[question._id] = "Este campo é obrigatório";
          hasErrors = true;
        }

        if (
          question.answerType === AnswerType.Options &&
          question.collection === AnswerCollectionType.Multiple
        ) {
          if (!Array.isArray(answer) || answer.length === 0) {
            newErrors[question._id] = "Selecione pelo menos uma opção";
            hasErrors = true;
          }
        }
      }
    });

    setErrors(newErrors);
    return !hasErrors;
  };

  // Clean answers: only include visible questions from this section
  const cleanAnswers = (
    currentAnswers: Record<string, unknown>
  ): Record<string, unknown> => {
    const cleanedAnswers: Record<string, unknown> = {};

    section.questions.forEach((question) => {
      if (evaluateCondition(question.conditions)) {
        if (currentAnswers[question._id] !== undefined) {
          cleanedAnswers[question._id] = currentAnswers[question._id];
        }
      }
    });

    return cleanedAnswers;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const cleanedAnswers = cleanAnswers(answers);

    if (isLastSection) {
      setIsSubmitting(true);
      setTimeout(() => {
        modals.modalConfirmSubscription.open();
        setIsSubmitting(false);
      }, 300);
    } else {
      onAdvance(cleanedAnswers);
    }
  };

  const ModalConfirmSubscription = () => {
    return !modals.modalConfirmSubscription.isOpen ? null : (
      <ConfirmSubscription
        isOpen={modals.modalConfirmSubscription.isOpen}
        handleClose={() => {
          modals.modalConfirmSubscription.close();
        }}
        handleConfirm={() => {
          modals.modalConfirmSubscription.close();
          const cleanedAnswers = cleanAnswers(answers);
          onAdvance(cleanedAnswers);
        }}
      />
    );
  };

  if (isInitializing) {
    return <FormSkeleton section={section} />;
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="w-full flex flex-col gap-4 md:gap-2 mt-8 mb-16 animate-in fade-in duration-300"
      >
        <Text className="text-start px-4" size="secondary">
          {section.name}
        </Text>
        {section.description && (
          <p className="text-gray-600/90 mb-2">{section.description}</p>
        )}
        {section.questions.map((question) => (
          <div key={question._id}>
            {evaluateCondition(question.conditions) && (
              <>
                {question.answerType === AnswerType.Text && (
                  <QuestionText
                    question={question}
                    handleChange={handleChange}
                    error={errors[question._id]}
                    value={answers[question._id] as string | undefined}
                  />
                )}
                {question.answerType === AnswerType.Boolean && (
                  <QuestionBoolean
                    question={question}
                    handleChange={handleChange}
                    error={errors[question._id]}
                    value={answers[question._id] as boolean | undefined}
                  />
                )}
                {question.answerType === AnswerType.Options &&
                  question.collection === AnswerCollectionType.Single && (
                    <QuestionOptions
                      question={question}
                      handleChange={handleChange}
                      error={errors[question._id]}
                      value={answers[question._id] as string | undefined}
                    />
                  )}
                {question.answerType === AnswerType.Options &&
                  question.collection === AnswerCollectionType.Multiple && (
                    <QuestionOptionsMultiple
                      question={question}
                      handleChange={handleChange}
                      error={errors[question._id]}
                    />
                  )}
                {question.answerType === AnswerType.Number && (
                  <QuestionNumber
                    question={question}
                    handleChange={handleChange}
                    error={errors[question._id]}
                    value={answers[question._id] as number | "" | undefined}
                  />
                )}
                <AjudaDaPergunta
                  question={question}
                  comErro={!!errors[question._id]}
                  aviso={avisoDaMoeda(question.format, answers[question._id])}
                />
              </>
            )}
          </div>
        ))}
        {Object.keys(errors).length > 0 && (
          <p className="text-sm text-redError font-semibold text-end">
            Por favor, preencha todos os campos obrigatórios
          </p>
        )}
        <div className="flex flex-col-reverse sm:flex-row gap-4">
          {isFirstSection ? (
            <AlertDialogUI
              title="Tem certeza que deseja voltar?"
              description="Se você deixar o formulário, perderá todas as informações já preenchidas"
              onConfirm={onBack}
            >
              <AlertDialogTrigger className="w-full">
                <div className="bg-orange w-full h-12 flex justify-center items-center text-white font-bold rounded-md hover:bg-orange/90 transition-colors duration-200 cursor-pointer">
                  Voltar
                </div>
              </AlertDialogTrigger>
            </AlertDialogUI>
          ) : (
            <button
              type="button"
              onClick={onBack}
              className="w-full h-12 bg-orange text-white font-bold rounded-md hover:bg-orange/90 transition-colors duration-200 cursor-pointer"
            >
              Voltar
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 bg-green2 text-white font-bold rounded-md hover:bg-green2/90 transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isSubmitting ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Processando...</span>
              </div>
            ) : isLastSection ? (
              "Confirmar"
            ) : (
              "Próximo"
            )}
          </button>
        </div>
      </form>
      {ModalConfirmSubscription()}
    </>
  );
}
