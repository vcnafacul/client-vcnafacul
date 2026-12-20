import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  AnswerCollectionType,
  AnswerType,
  QuestionForm,
} from "@/types/partnerPrepForm/questionForm";

vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok" } }),
}));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const createRule = vi.fn();
vi.mock("@/services/partnerPrepForm/createRule", () => ({
  createRule: (...args: unknown[]) => createRule(...args),
}));

import { ModalCreateRule } from "./modalCreateRule";

const pergunta = (
  _id: string,
  text: string,
  answerType: AnswerType,
  options?: string[],
) =>
  ({
    _id,
    text,
    answerType,
    options,
    collection: AnswerCollectionType.Single,
    active: true,
  }) as unknown as QuestionForm;

describe("ModalCreateRule (tickets/059/01, R33)", () => {
  it("o listbox da pergunta vinculada está na árvore de acessibilidade e a escolha mostra a pontuação por opção", () => {
    render(
      <ModalCreateRule
        isOpen
        handleClose={vi.fn()}
        onSuccess={vi.fn()}
        questions={[
          pergunta("p1", "Cor", AnswerType.Options, ["Azul", "Verde"]),
          pergunta("p2", "Renda", AnswerType.Number),
        ]}
      />,
    );
    const gatilho = screen.getByRole("combobox", { name: /Pergunta Vinculada/ });
    // Sem escolha implícita: o placeholder aparece, não a primeira pergunta (R36).
    expect(gatilho).toHaveTextContent("Selecione uma pergunta");

    fireEvent.keyDown(gatilho, { key: "Enter" });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "Cor" }));

    expect(screen.getByText("Pontuação por Opção")).toBeInTheDocument();
    expect(screen.getByLabelText("Pontos para Azul")).toHaveValue(0);
  });

  it("Criar Regra sem preencher mostra os erros embaixo dos campos", () => {
    render(
      <ModalCreateRule isOpen handleClose={vi.fn()} onSuccess={vi.fn()} questions={[]} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Criar Regra" }));
    expect(screen.getByText("Nome é obrigatório")).toBeInTheDocument();
    expect(screen.getByText("Descrição é obrigatória")).toBeInTheDocument();
    expect(screen.getAllByText("Selecione uma pergunta")).toHaveLength(2); // placeholder e erro
  });

  describe("limites da faixa numérica (tickets/064, card 02)", () => {
    const preencherFaixasEncostadas = () => {
      render(
        <ModalCreateRule
          isOpen
          handleClose={vi.fn()}
          onSuccess={vi.fn()}
          questions={[pergunta("p2", "Renda", AnswerType.Number)]}
        />,
      );
      fireEvent.change(screen.getByLabelText(/Nome da Regra/), { target: { value: "Renda" } });
      fireEvent.change(screen.getByLabelText(/Descrição/), { target: { value: "Faixas de renda" } });
      const gatilho = screen.getByRole("combobox", { name: /Pergunta Vinculada/ });
      fireEvent.keyDown(gatilho, { key: "Enter" });
      fireEvent.click(screen.getByRole("option", { name: "Renda" }));

      fireEvent.click(screen.getByRole("button", { name: "Adicionar Faixa" }));
      const mins = screen.getAllByLabelText("Mín");
      const maxs = screen.getAllByLabelText("Máx");
      const pontos = screen.getAllByLabelText("Pontos");
      fireEvent.change(mins[0], { target: { value: "0" } });
      fireEvent.change(maxs[0], { target: { value: "1000" } });
      fireEvent.change(pontos[0], { target: { value: "10" } });
      fireEvent.change(mins[1], { target: { value: "1000" } });
      fireEvent.change(maxs[1], { target: { value: "2000" } });
      fireEvent.change(pontos[1], { target: { value: "5" } });
    };

    it("cada limite preenchido ganha a opção “entra na faixa”, marcada por padrão", () => {
      preencherFaixasEncostadas();
      expect(screen.getAllByRole("checkbox", { name: "o máximo (1000)" })[0]).toBeChecked();
      expect(screen.getByRole("checkbox", { name: "o mínimo (1000)" })).toBeChecked();
    });

    it("faixas encostadas com o limite nas duas: avisa e não cria", () => {
      createRule.mockReset();
      preencherFaixasEncostadas();
      fireEvent.click(screen.getByRole("button", { name: "Criar Regra" }));
      expect(
        screen.getByText(/As faixas 0–1000 e 1000–2000 incluem o mesmo valor \(1000\)/),
      ).toBeInTheDocument();
      expect(createRule).not.toHaveBeenCalled();
    });

    it("desmarcando o limite em uma delas, cria com includeMax: false", async () => {
      createRule.mockReset();
      createRule.mockResolvedValue({ _id: "nova" });
      preencherFaixasEncostadas();
      fireEvent.click(screen.getAllByRole("checkbox", { name: "o máximo (1000)" })[0]);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Criar Regra" }));
      });
      await waitFor(() => expect(createRule).toHaveBeenCalled());
      const dto = createRule.mock.calls[0][0] as { config: { ranges: unknown[] } };
      expect(dto.config.ranges).toEqual([
        { min: 0, max: 1000, points: 10, includeMin: true, includeMax: false },
        { min: 1000, max: 2000, points: 5, includeMin: true, includeMax: true },
      ]);
    });
  });
});
