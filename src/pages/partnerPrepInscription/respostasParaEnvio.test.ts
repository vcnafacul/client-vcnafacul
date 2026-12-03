import { describe, expect, it } from "vitest";
import {
  AnswerType,
  NumberFormat,
} from "@/types/partnerPrepForm/questionForm";
import { SectionForm } from "@/types/partnerPrepForm/sectionForm";
import { respostasParaEnvio } from "./respostasParaEnvio";

const secoes = [
  {
    _id: "s1",
    questions: [
      { _id: "renda", text: "Renda da família", answerType: AnswerType.Number, format: NumberFormat.Currency },
      { _id: "pessoas", text: "Pessoas na casa", answerType: AnswerType.Number },
      { _id: "bairro", text: "Bairro", answerType: AnswerType.Text },
      { _id: "oculta", text: "Pergunta condicional não exibida", answerType: AnswerType.Text },
    ],
  },
] as unknown as SectionForm[];

describe("respostasParaEnvio (065-04c)", () => {
  it("⚠️ o formato da pergunta de número vai junto da resposta", () => {
    const [renda] = respostasParaEnvio(secoes, { renda: 1234.56 });
    expect(renda).toEqual({
      questionId: "renda",
      question: "Renda da família",
      answer: 1234.56,
      format: "currency",
    });
  });

  it("pergunta sem formato não ganha a chave; sem resposta não entra", () => {
    const respostas = respostasParaEnvio(secoes, { pessoas: 4, bairro: "Centro" });
    expect(respostas).toEqual([
      { questionId: "pessoas", question: "Pessoas na casa", answer: 4 },
      { questionId: "bairro", question: "Bairro", answer: "Centro" },
    ]);
  });

  it("R$ 0,00 é resposta e é enviada", () => {
    expect(respostasParaEnvio(secoes, { renda: 0 })[0].answer).toBe(0);
  });
});
