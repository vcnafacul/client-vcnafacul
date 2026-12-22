import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const getRoleNew = vi.hoisted(() => vi.fn().mockResolvedValue([]));
vi.mock("@/services/roles/getRole", () => ({ getRoleNew }));
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tk" } }),
}));

import { ModalAtribuirPerfis } from "@/components/perfis/ModalAtribuirPerfis";

const prof = { id: "r1", name: "Professor" };
const monitor = { id: "r2", name: "Monitor" };
const plataforma = { id: "p1", name: "Revisor do projeto" };

const montar = (
  over: Partial<Parameters<typeof ModalAtribuirPerfis>[0]> = {},
) => {
  const onSalvar = vi.fn().mockResolvedValue(undefined);
  render(
    <ModalAtribuirPerfis
      isOpen
      handleClose={vi.fn()}
      opcoes={[prof, monitor]}
      perfisDaPessoa={[prof, plataforma]}
      rotuloDoOutroLado="Outros perfis (não mudam aqui)"
      onSalvar={onSalvar}
      {...over}
    />,
  );
  return { onSalvar };
};

const editar = () => fireEvent.click(screen.getByRole("button", { name: "Editar" }));
const caixa = (nome: string) => screen.getByRole("checkbox", { name: nome });

describe("ModalAtribuirPerfis (066/08a)", () => {
  it("sem perfil nenhum: só as permissões de aluno", () => {
    montar({ perfisDaPessoa: [] });
    expect(screen.getByText(/Sem perfil: só as permissões de aluno/)).toBeInTheDocument();
  });

  it("sem opções carregadas, o rótulo do outro lado fica neutro", () => {
    montar({ opcoes: [], rotuloDoOutroLado: "Funções em cursinho" });
    expect(screen.getByText("Outros perfis")).toBeInTheDocument();
    expect(screen.queryByText("Funções em cursinho")).toBeNull();
  });

  it("o perfil do outro lado aparece só para leitura, fora das opções", () => {
    montar();
    expect(screen.getByText("Outros perfis (não mudam aqui)")).toBeInTheDocument();
    expect(screen.getByText("Revisor do projeto")).toBeInTheDocument();
    editar();
    expect(screen.queryByRole("checkbox", { name: "Revisor do projeto" })).toBeNull();
  });

  it("marca 2, mostra o que muda e manda os dois", async () => {
    const { onSalvar } = montar();
    editar();
    expect(caixa("Professor")).toBeChecked();
    fireEvent.click(caixa("Monitor"));
    expect(screen.getByText(/Ganha: Monitor/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(onSalvar).toHaveBeenCalledWith(["r1", "r2"]));
  });

  it("desmarcar todos = sem perfil, e manda lista vazia", async () => {
    const { onSalvar } = montar();
    editar();
    fireEvent.click(caixa("Professor"));
    expect(screen.getByText(/Perde: Professor/)).toBeInTheDocument();
    expect(screen.getByText(/fica sem perfil/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(onSalvar).toHaveBeenCalledWith([]));
  });

  it("sem mudança, Salvar fica desabilitado", () => {
    montar();
    editar();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });

  it("⚠️ erro da api aparece no modal, que continua aberto em edição", async () => {
    const onSalvar = vi
      .fn()
      .mockRejectedValue(new Error("Todas as funções têm de ser deste cursinho."));
    montar({ onSalvar });
    editar();
    fireEvent.click(caixa("Monitor"));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(
      await screen.findByText("Todas as funções têm de ser deste cursinho."),
    ).toBeInTheDocument();
    expect(caixa("Monitor")).toBeChecked();
  });

  it("mais de 5 marcados: aviso e Salvar desabilitado", () => {
    const opcoes = Array.from({ length: 6 }, (_, i) => ({
      id: `o${i}`,
      name: `Função ${i}`,
    }));
    montar({ opcoes, perfisDaPessoa: [] });
    editar();
    opcoes.forEach((o) => fireEvent.click(caixa(o.name)));
    expect(screen.getByText("No máximo 5 perfis.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });

  it("só perfis que não mudam aqui: não diz 'sem perfil' e não busca permissões", () => {
    montar({ perfisDaPessoa: [plataforma] });
    expect(screen.getByText(/Nenhum perfil que você possa mudar aqui/)).toBeInTheDocument();
    expect(screen.queryByText(/Sem perfil:/)).toBeNull();
    expect(getRoleNew).not.toHaveBeenCalled();
  });
});
