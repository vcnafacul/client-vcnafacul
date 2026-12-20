import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QuestionForm } from "@/types/partnerPrepForm/questionForm";

vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok" } }),
}));
vi.mock("@/lib/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { ModalCreateQuestion } from "./modalCreateQuestion";

/*
  tickets/065-04b: ao criar pergunta de número, o cursinho escolhe o formato
  (inteiro, decimal ou moeda). Só pergunta de número envia o campo.
*/
const montar = () => {
  const createFn = vi.fn().mockResolvedValue({ _id: "q1" } as QuestionForm);
  render(
    <ModalCreateQuestion
      isOpen
      handleClose={vi.fn()}
      sectionId="s1"
      onSuccess={vi.fn()}
      createFn={createFn}
    />,
  );
  fireEvent.change(screen.getByLabelText(/Texto da Pergunta/), {
    target: { value: "Renda da família" },
  });
  return { createFn };
};

/** Select do Radix: abre pelo teclado, como no `options-select.test`. */
const escolherTipo = async (nome: string) => {
  fireEvent.keyDown(screen.getByRole("combobox", { name: /Tipo de Resposta/ }), {
    key: "Enter",
  });
  fireEvent.click(await screen.findByRole("option", { name: nome }));
};

const criar = async (createFn: ReturnType<typeof vi.fn>) => {
  fireEvent.click(screen.getByRole("button", { name: "Criar Questão" }));
  await waitFor(() => expect(createFn).toHaveBeenCalled());
  return createFn.mock.calls[0][0];
};

describe("ModalCreateQuestion — formato do número (065-04b)", () => {
  it("o formato só aparece em pergunta de número, com Inteiro marcado", async () => {
    montar();
    expect(screen.queryByText("Formato do número")).toBeNull();

    await escolherTipo("Número");

    expect(screen.getByText("Formato do número")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Inteiro/ })).toBeChecked();
  });

  it("⚠️ Número + Moeda envia format: currency", async () => {
    const { createFn } = montar();
    await escolherTipo("Número");
    fireEvent.click(screen.getByRole("radio", { name: /Moeda/ }));

    expect(await criar(createFn)).toMatchObject({
      answerType: "Number",
      format: "currency",
    });
  });

  it("Número sem mexer no formato envia inteiro", async () => {
    const { createFn } = montar();
    await escolherTipo("Número");

    expect(await criar(createFn)).toMatchObject({ format: "integer" });
  });

  it("⚠️ escolheu Moeda e trocou para Texto: não envia formato", async () => {
    const { createFn } = montar();
    await escolherTipo("Número");
    fireEvent.click(screen.getByRole("radio", { name: /Moeda/ }));
    await escolherTipo("Texto");

    const enviado = await criar(createFn);
    expect(enviado.answerType).toBe("Text");
    expect(enviado.format).toBeUndefined();
  });
});
