import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FiltroPorColuna } from "./FiltroPorColuna";

const opcoes = async (podeVerContato: boolean, podeVerCpf: boolean) => {
  const onChange = vi.fn();
  render(
    <FiltroPorColuna
      podeVerContato={podeVerContato}
      podeVerCpf={podeVerCpf}
      onChange={onChange}
    />,
  );
  fireEvent.click(screen.getByRole("combobox", { name: "Coluna do filtro" }));
  const lista = await screen.findAllByRole("option");
  return { onChange, nomes: lista.map((o) => o.textContent) };
};

describe("FiltroPorColuna", () => {
  it.each([
    ["só visualiza", false, false, ["Nº de matrícula", "Turma", "Nascimento"]],
    ["gerencia estudantes", true, false, ["Nº de matrícula", "Turma", "Email", "Telefone", "Nascimento"]],
    ["gerencia o processo seletivo", false, true, ["Nº de matrícula", "Turma", "CPF", "Nascimento"]],
    ["gerencia os dois", true, true, ["Nº de matrícula", "Turma", "Email", "Telefone", "CPF", "Nascimento"]],
  ])("quem %s vê só as colunas que pode filtrar", async (_, contato, cpf, esperado) => {
    expect((await opcoes(contato, cpf)).nomes).toEqual(esperado);
  });

  it("filtra pela coluna escolhida", async () => {
    const { onChange } = await opcoes(true, false);
    fireEvent.click(screen.getByRole("option", { name: "Email" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Valor do filtro" }), {
      target: { value: "ana@" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ field: "email", value: "ana@", operator: "contains" });
  });
});
