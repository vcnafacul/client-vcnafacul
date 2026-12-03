import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SectionForm } from "@/types/partnerPrepForm/sectionForm";
import {
  AnswerCollectionType,
  AnswerType,
  NumberFormat,
  QuestionForm,
} from "@/types/partnerPrepForm/questionForm";
import { PartnerPrepInscriptionStepForm } from "./partnerPrepInscriptionStepForm";

/*
  tickets/065-04b: pergunta de número com formato. A renda chegava como "1",
  "2", "1,5"; com o formato de moeda o campo mostra R$ e envia número.
*/
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const pergunta = (id: string, format?: NumberFormat): QuestionForm =>
  ({
    _id: id,
    text: `Pergunta ${id}`,
    answerType: AnswerType.Number,
    format,
    collection: AnswerCollectionType.Single,
    active: true,
    order: 0,
  }) as QuestionForm;

const montar = async (
  questions: QuestionForm[],
  allAnswers: Record<string, unknown> = {},
) => {
  vi.useFakeTimers();
  const onAdvance = vi.fn();
  const section = { _id: "s1", name: "Renda", questions } as unknown as SectionForm;
  render(
    <PartnerPrepInscriptionStepForm
      section={section}
      allAnswers={allAnswers}
      isFirstSection={false}
      isLastSection={false}
      onAdvance={onAdvance}
      onBack={vi.fn()}
    />,
  );
  // o formulário mostra um esqueleto por 100 ms antes das perguntas
  await act(async () => {
    vi.advanceTimersByTime(150);
  });
  vi.useRealTimers();
  return { onAdvance };
};

const campo = (id: string) => document.getElementById(id) as HTMLInputElement;
const digitar = (id: string, texto: string) =>
  fireEvent.change(campo(id), { target: { value: texto } });
const avancar = () => fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

describe("PartnerPrepInscriptionStepForm — formato do número (065-04b)", () => {
  it("⚠️ moeda: mostra R$ com milhar e centavos e envia número", async () => {
    const { onAdvance } = await montar([pergunta("renda", NumberFormat.Currency)]);

    expect(campo("renda").type).toBe("text");
    expect(campo("renda").inputMode).toBe("numeric");

    // cada tecla chega com o texto do campo mais o dígito novo
    for (const tecla of "123456") digitar("renda", campo("renda").value + tecla);
    expect(campo("renda").value).toBe("R$ 1.234,56");

    avancar();
    expect(onAdvance).toHaveBeenCalledWith({ renda: 1234.56 });
  });

  it("moeda: R$ 0,00 é resposta válida (família sem renda)", async () => {
    const { onAdvance } = await montar([pergunta("renda", NumberFormat.Currency)]);

    digitar("renda", "0");
    expect(campo("renda").value).toBe("R$ 0,00");
    expect(screen.queryByRole("status")).toBeNull();

    avancar();
    expect(onAdvance).toHaveBeenCalledWith({ renda: 0 });
  });

  it("moeda: valor abaixo de R$ 100 avisa, mas não bloqueia", async () => {
    const { onAdvance } = await montar([pergunta("renda", NumberFormat.Currency)]);

    digitar("renda", "200");
    expect(screen.getByRole("status").textContent).toContain("R$ 2,00");

    avancar();
    expect(onAdvance).toHaveBeenCalledWith({ renda: 2 });
  });

  it("moeda: campo vazio continua obrigatório", async () => {
    const { onAdvance } = await montar([pergunta("renda", NumberFormat.Currency)]);

    digitar("renda", "5");
    digitar("renda", "");
    avancar();

    expect(await screen.findByText("Este campo é obrigatório")).toBeTruthy();
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it("decimal: aceita vírgula e até 2 casas, e envia número", async () => {
    const { onAdvance } = await montar([pergunta("nota", NumberFormat.Decimal)]);

    expect(campo("nota").inputMode).toBe("decimal");
    digitar("nota", "7,");
    digitar("nota", "7,5");
    digitar("nota", "7,555"); // ignorado
    digitar("nota", "abc"); // ignorado
    expect(campo("nota").value).toBe("7,5");

    avancar();
    expect(onAdvance).toHaveBeenCalledWith({ nota: 7.5 });
  });

  it("ao voltar para a seção, moeda e decimal abrem com o que foi respondido", async () => {
    await montar(
      [pergunta("renda", NumberFormat.Currency), pergunta("nota", NumberFormat.Decimal)],
      { renda: 1500, nota: 8.25 },
    );

    expect(campo("renda").value).toBe("R$ 1.500,00");
    expect(campo("nota").value).toBe("8,25");
  });

  it.each([undefined, NumberFormat.Integer])(
    "⚠️ sem formato ou inteiro (%s): como antes, só inteiro",
    async (format) => {
      const { onAdvance } = await montar([pergunta("pessoas", format)]);

      expect(campo("pessoas").type).toBe("number");
      digitar("pessoas", "4");
      digitar("pessoas", "4.5"); // ignorado
      avancar();

      expect(onAdvance).toHaveBeenCalledWith({ pessoas: 4 });
    },
  );
});
