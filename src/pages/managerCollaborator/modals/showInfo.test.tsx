import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/prepCourse/collaborator/get-collaborator-frentes", () => ({
  getCollaboratorFrentesEnriched: vi
    .fn()
    .mockResolvedValue({ frentes: [], materias: [] }),
}));
const auth = vi.hoisted(() => ({ permissao: {} as Record<string, boolean> }));
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok", permissao: auth.permissao } }),
}));
vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn(), loading: vi.fn() },
}));

import { Roles } from "@/enums/roles/roles";
import { CollaboratorColumns } from "..";
import { ShowInfo } from "./showInfo";
import { mensagemDaAtivacao } from "./textosDaAtivacao";

const colaborador = (actived: boolean): CollaboratorColumns => ({
  id: "c-1",
  photo: "",
  description: "",
  actived,
  lastAccess: new Date("2026-10-01T10:00:00Z"),
  createdAt: new Date(),
  updatedAt: new Date(),
  userId: "u-1",
  name: "Ana Lima",
  email: "ana@x.com",
  phone: "11999999999",
  role: { id: "r-prof", name: "Professor" },
  roles: [{ id: "r-prof", name: "Professor" }],
});

const abrir = (actived: boolean, handleActive = vi.fn()) => {
  render(
    <ShowInfo
      isOpen
      handleClose={vi.fn()}
      collaborator={colaborador(actived)}
      handleActive={handleActive}
      handleDescription={vi.fn()}
      openUpdateRole={vi.fn()}
    />,
  );
  return { handleActive };
};

/** 2026-10-19: inativar saiu da tela; a chave só existe para ativar. */
describe("ShowInfo — só ativar", () => {
  beforeEach(() => vi.clearAllMocks());

  it("colaborador ativo: não há chave (não dá para inativar)", () => {
    abrir(true);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText(/^Inativar /)).toBeNull();
  });

  it("inativo: a chave ativa direto e some depois", async () => {
    const { handleActive } = abrir(false, vi.fn().mockResolvedValue(true));
    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(handleActive).toHaveBeenCalledWith("c-1", true));
    await waitFor(() => expect(screen.queryByRole("switch")).toBeNull());
  });

  it("falhou: a chave continua, desligada e habilitada", async () => {
    const { handleActive } = abrir(false, vi.fn().mockResolvedValue(false));
    const chave = screen.getByRole("switch") as HTMLButtonElement;
    fireEvent.click(chave);
    await waitFor(() => expect(handleActive).toHaveBeenCalled());
    await waitFor(() => expect(chave.disabled).toBe(false));
    expect(chave).toHaveAttribute("aria-checked", "false");
  });

  it("a chave fica desabilitada enquanto a requisição anda", async () => {
    let terminar: (ok: boolean) => void = () => {};
    abrir(
      false,
      vi.fn(() => new Promise<boolean>((r) => (terminar = r))),
    );
    const chave = screen.getByRole("switch") as HTMLButtonElement;
    fireEvent.click(chave);
    await waitFor(() => expect(chave.disabled).toBe(true));
    terminar(false);
    await waitFor(() => expect(chave.disabled).toBe(false));
  });
});

/** tickets/077 04 */
describe("ShowInfo — representante", () => {
  const abrirComo = (isRepresentative: boolean, daPlataforma = false) => {
    auth.permissao = daPlataforma ? { [Roles.alterarPermissao]: true } : {};
    render(
      <ShowInfo
        isOpen
        handleClose={vi.fn()}
        collaborator={{ ...colaborador(true), isRepresentative }}
        handleActive={vi.fn()}
        handleDescription={vi.fn()}
        openUpdateRole={vi.fn()}
        handleExcluir={vi.fn()}
      />,
    );
    return {
      funcao: screen.getByRole("button", { name: "Editar Função" }),
      excluir: screen.getByRole("button", { name: "Excluir do cursinho" }),
    };
  };
  afterEach(() => {
    auth.permissao = {};
  });

  it("⚠️ o cursinho não troca a função nem exclui, e vê o motivo", () => {
    const { funcao, excluir } = abrirComo(true);
    expect(funcao).toBeDisabled();
    expect(excluir).toBeDisabled();
    expect(
      screen.getByText(/Só a administração do projeto pode trocar/),
    ).toBeInTheDocument();
  });

  it("a administração do projeto troca a função, mas não exclui", () => {
    const { funcao, excluir } = abrirComo(true, true);
    expect(funcao).toBeEnabled();
    expect(excluir).toBeDisabled();
  });

  it("colaborador comum: nada muda", () => {
    const { funcao, excluir } = abrirComo(false);
    expect(funcao).toBeEnabled();
    expect(excluir).toBeEnabled();
    expect(screen.queryByText("Representante do cursinho")).toBeNull();
  });
});

describe("textos da ativação", () => {
  it("mensagem de sucesso conforme a resposta", () => {
    expect(
      mensagemDaAtivacao({ actived: false, roles: [], funcaoRestaurada: false }),
    ).toBe("Colaborador inativado.");
    expect(
      mensagemDaAtivacao({
        actived: true,
        funcaoRestaurada: true,
        roles: [{ id: "r", name: "Professor" }],
      }),
    ).toBe('Colaborador reativado com a função "Professor".');
    // tickets/066 08b: com várias, todas na frase
    expect(
      mensagemDaAtivacao({
        actived: true,
        funcaoRestaurada: true,
        roles: [
          { id: "a", name: "Monitor" },
          { id: "b", name: "Professor" },
        ],
      }),
    ).toBe('Colaborador reativado. Agora tem "Monitor" e "Professor".');
    // inativado antes de existir a função guardada: nada para devolver
    expect(
      mensagemDaAtivacao({ actived: true, roles: [], funcaoRestaurada: false }),
    ).toBe(
      "Colaborador reativado. Escolha a função em Editar Função.",
    );
  });
});
