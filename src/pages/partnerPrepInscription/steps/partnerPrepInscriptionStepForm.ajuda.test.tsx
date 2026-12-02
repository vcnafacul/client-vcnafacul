import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SectionForm } from "@/types/partnerPrepForm/sectionForm";
import {
  AnswerCollectionType,
  AnswerType,
  QuestionForm,
} from "@/types/partnerPrepForm/questionForm";
import { PartnerPrepInscriptionStepForm } from "./partnerPrepInscriptionStepForm";

/*
  tickets/065-04a: o texto de ajuda só aparecia como placeholder (some ao
  digitar) em texto e número, e não aparecia em opções nem em sim/não.
*/
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const pergunta = (
  id: string,
  answerType: AnswerType,
  helpText?: string,
  extra: Partial<QuestionForm> = {},
): QuestionForm =>
  ({
    _id: id,
    text: `Pergunta ${id}`,
    helpText,
    answerType,
    collection: AnswerCollectionType.Single,
    active: true,
    order: 0,
    ...extra,
  }) as QuestionForm;

const montar = async (questions: QuestionForm[]) => {
  vi.useFakeTimers();
  const section = { _id: "s1", name: "Renda", questions } as unknown as SectionForm;
  render(
    <PartnerPrepInscriptionStepForm
      section={section}
      allAnswers={{}}
      isFirstSection={false}
      isLastSection={false}
      onAdvance={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  // o formulário mostra um esqueleto por 100 ms antes das perguntas
  await act(async () => {
    vi.advanceTimersByTime(150);
  });
  vi.useRealTimers();
};

describe("PartnerPrepInscriptionStepForm — texto de ajuda (065-04a)", () => {
  it("aparece na tela em todos os tipos de pergunta", async () => {
    await montar([
      pergunta("texto", AnswerType.Text, "Ajuda do texto"),
      pergunta("numero", AnswerType.Number, "Ajuda do número"),
      pergunta("simnao", AnswerType.Boolean, "Ajuda do sim ou não"),
      pergunta("opcoes", AnswerType.Options, "Ajuda das opções", { options: ["A", "B"] }),
      pergunta("varias", AnswerType.Options, "Ajuda das várias", {
        options: ["A", "B"],
        collection: AnswerCollectionType.Multiple,
      }),
    ]);

    for (const texto of [
      "Ajuda do texto",
      "Ajuda do número",
      "Ajuda do sim ou não",
      "Ajuda das opções",
      "Ajuda das várias",
    ]) {
      expect(screen.getByText(texto)).toBeTruthy();
    }
  });

  it("não é mais o placeholder: o campo aponta para o texto", async () => {
    await montar([pergunta("texto", AnswerType.Text, "Ajuda do texto")]);

    const campo = document.getElementById("texto") as HTMLInputElement;
    expect(campo.placeholder).toBe("Sua resposta...");
    expect(campo.getAttribute("aria-describedby")).toBe("texto-ajuda");
    expect(document.getElementById("texto-ajuda")?.textContent).toBe("Ajuda do texto");
  });

  it("continua na tela com o erro de campo obrigatório", async () => {
    await montar([pergunta("texto", AnswerType.Text, "Ajuda do texto")]);

    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    expect(await screen.findByText("Este campo é obrigatório")).toBeTruthy();
    expect(screen.getByText("Ajuda do texto")).toBeTruthy();
  });

  it('pergunta sem ajuda (ou com "undefined" de cópia antiga) não ganha texto', async () => {
    await montar([
      pergunta("sem", AnswerType.Text),
      pergunta("copia", AnswerType.Text, "undefined"),
    ]);

    expect(document.getElementById("sem-ajuda")).toBeNull();
    expect(document.getElementById("copia-ajuda")).toBeNull();
    expect(screen.queryByText("undefined")).toBeNull();
    expect((document.getElementById("copia") as HTMLInputElement).placeholder).toBe(
      "Sua resposta...",
    );
  });
});
