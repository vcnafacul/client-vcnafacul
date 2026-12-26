import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** 2026-10-19 — a tela de colaboradores no Dash V2. */
const m = vi.hoisted(() => ({
  permissao: {} as Record<string, boolean>,
  lista: vi.fn(),
  changeActive: vi.fn(),
  excluir: vi.fn(),
  atribuir: vi.fn(),
  mensagens: [] as string[],
}));
vi.mock(
  "@/services/prepCourse/collaborator/change-active",
  async (original) => ({
    ...(await original<object>()),
    changeActive: m.changeActive,
  }),
);
vi.mock("@/services/prepCourse/collaborator/excluir", () => ({
  excluirColaborador: m.excluir,
}));
// Roda a ação e guarda a mensagem de sucesso, sem toast de verdade.
vi.mock("@/hooks/useToastAsync", () => ({
  useToastAsync:
    () =>
    async (o: {
      action: () => Promise<unknown>;
      successMessage?: string | ((r: unknown) => string);
      onSuccess?: (r: unknown) => void;
    }) => {
      const r = await o.action();
      m.mensagens.push(
        typeof o.successMessage === "function" ? o.successMessage(r) : (o.successMessage ?? ""),
      );
      o.onSuccess?.(r);
    },
}));
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tk", permissao: m.permissao } }),
}));
vi.mock("@/services/prepCourse/collaborator/get-collaborator", () => ({
  getTodosOsColaboradores: m.lista,
}));
vi.mock("@/services/content/getMaterias", () => ({
  getMaterias: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/services/prepCourse/collaborator/get-collaborator-frentes-batch", () => ({
  getCollaboratorFrentesBatch: vi.fn().mockResolvedValue({}),
}));
vi.mock("@/services/prepCourse/atribuirFuncaoColaborador", () => ({
  atribuirFuncaoColaborador: m.atribuir,
}));
// O modal real tem teste próprio; aqui ele só salva ["r2"] e mostra o erro.
vi.mock("./modals/ModalUpdateRoleUser", () => {
  function ModalFalso({
    isOpen,
    updateUserRole,
  }: {
    isOpen: boolean;
    updateUserRole: (ids: string[]) => Promise<void>;
  }) {
    const [erro, setErro] = useState("");
    return isOpen ? (
      <div data-modal-funcoes>
        <button
          onClick={() =>
            updateUserRole(["r2"]).catch((e: Error) => setErro(e.message))
          }
        >
          salvar-r2
        </button>
        {erro && <p>{erro}</p>}
      </div>
    ) : null;
  }
  return { default: ModalFalso };
});
vi.mock("@/services/prepCourse/getRolesAtribuiveis", () => ({
  getRolesAtribuiveis: vi.fn().mockResolvedValue([{ id: "r2", name: "Monitor" }]),
}));
vi.mock("@/services/prepCourse/collaborator/get-photo", () => ({
  getPhotoCollaborator: vi.fn().mockRejectedValue(new Error("sem foto")),
  isLegacyPhotoKey: () => false,
}));
vi.mock("./modals/ModalEditRole", () => ({
  default: ({
    isOpen,
    funcoesDoRepresentante,
  }: {
    isOpen: boolean;
    funcoesDoRepresentante: string[];
  }) => (isOpen ? <p>protegidas: [{funcoesDoRepresentante.join(",")}]</p> : null),
}));
vi.mock("./modals/showInfo", () => ({
  ShowInfo: ({
    collaborator,
    handleActive,
    handleExcluir,
    openUpdateRole,
  }: {
    collaborator: {
      id: string;
      name: string;
      role: { name: string } | null;
      isRepresentative?: boolean;
    };
    handleActive: (id: string, ativo: boolean) => Promise<boolean>;
    handleExcluir: (id: string) => void;
    openUpdateRole: () => void;
  }) => (
    <div role="dialog">
      detalhe de {collaborator.name} · função {collaborator.role?.name ?? "nenhuma"}
      {collaborator.isRepresentative && " · representante"}
      <button onClick={() => handleActive(collaborator.id, false)}>inativar</button>
      <button
        onClick={() =>
          handleActive(collaborator.id, true).then((ok) =>
            m.mensagens.push(`ativou: ${ok}`),
          )
        }
      >
        ativar
      </button>
      <button onClick={() => handleExcluir(collaborator.id)}>excluir</button>
      <button onClick={openUpdateRole}>trocar-funcoes</button>
    </div>
  ),
}));
vi.mock("./ListaDeExMembros", () => ({
  ListaDeExMembros: () => <p>lista de ex-membros</p>,
}));
vi.mock("@/components/dashV2/useAcimaDeSm", () => ({ useAcimaDeSm: () => true }));

import { Roles } from "@/enums/roles/roles";
import { ErroAtivaEmOutroCursinho } from "@/services/prepCourse/collaborator/change-active";
import ManagerCollaborator from ".";

const col = (over: Record<string, unknown> = {}) => ({
  id: "c1",
  photo: "",
  description: "",
  actived: true,
  createdAt: "2026-03-05T12:00:00Z",
  updatedAt: "2026-03-05T12:00:00Z",
  user: {
    id: "u1",
    name: "Ana Lima",
    email: "ana@x.com",
    phone: "11999999999",
    lastAccess: null,
    roles: [{ id: "r1", name: "Professor" }],
  },
  ...over,
});

const montar = () =>
  render(
    <MemoryRouter>
      <ManagerCollaborator />
    </MemoryRouter>,
  );

describe("Colaboradores no Dash V2", () => {
  beforeEach(() => {
    m.permissao = {};
    m.lista.mockResolvedValue([
      col(),
      col({
        id: "c2",
        actived: false,
        createdAt: "2025-08-01T12:00:00Z",
        user: { id: "u2", name: "Bruno Souza", email: "bruno@x.com", phone: "", lastAccess: null, roles: [{ id: "r2", name: "Monitor" }] },
      }),
    ]);
  });

  it("colunas sem Status, com 'Membro desde'; a linha abre o detalhe", async () => {
    montar();
    const tabela = await screen.findByRole("table");
    const cabecalho = within(tabela).getAllByRole("columnheader").map((h) => h.textContent);
    expect(cabecalho.join("|")).toMatch(/Nome.*Email.*Função.*Telefone.*Membro desde/);
    expect(cabecalho.join("|")).not.toMatch(/Status|Criado em/);
    expect(within(tabela).getByText("05/03/2026")).toBeInTheDocument();
    // inativo continua na lista, sem rótulo de status
    expect(within(tabela).getByText("Bruno Souza")).toBeInTheDocument();
    expect(within(tabela).queryByText(/Inativo|Ativo/)).toBeNull();

    fireEvent.click(within(tabela).getByText("Ana Lima"));
    expect(await screen.findByRole("dialog")).toHaveTextContent("detalhe de Ana Lima");
  });

  describe("representante (tickets/077 04)", () => {
    const abrirFuncoes = async (
      permissao: Record<string, boolean>,
      isRepresentative = true,
    ) => {
      m.permissao = { [Roles.gerenciarPermissoesCursinho]: true, ...permissao };
      m.lista.mockResolvedValue([
        col({ isRepresentative }),
        col({
          id: "c2",
          user: { id: "u2", name: "Bruno Souza", email: "b@x.com", phone: "", lastAccess: null, roles: [{ id: "r2", name: "Monitor" }] },
        }),
      ]);
      montar();
      await within(await screen.findByRole("table")).findByText("Ana Lima");
      fireEvent.click(screen.getByRole("button", { name: "Editar Função" }));
      return (await screen.findByText(/protegidas/)).textContent;
    };

    it("⚠️ admin do cursinho: as funções do representante vão protegidas", async () => {
      expect(await abrirFuncoes({})).toBe("protegidas: [r1]");
    });

    it("administração do projeto, ou lista sem representante: nada protegido", async () => {
      expect(await abrirFuncoes({ [Roles.alterarPermissao]: true })).toBe(
        "protegidas: []",
      );
      cleanup();
      expect(await abrirFuncoes({}, false)).toBe("protegidas: []");
    });

    it.each([
      ["Ana Lima", true],
      ["Bruno Souza", false],
    ])("o detalhe de %s sabe se é o representante (%s)", async (nome, sim) => {
      await abrirFuncoes({});
      fireEvent.click(within(screen.getByRole("table")).getByText(nome));
      const texto = (await screen.findByRole("dialog")).textContent;
      expect(texto!.includes("representante")).toBe(sim);
    });
  });

  it("⚠️ 066: colaborador sem perfil não derruba a lista e aparece 'Sem função'", async () => {
    m.lista.mockResolvedValue([
      col(),
      col({
        id: "c3",
        actived: false,
        user: {
          id: "u3",
          name: "Carla Dias",
          email: "carla@x.com",
          phone: "",
          lastAccess: null,
          // quem foi inativado: lista vazia
          roles: [],
        },
      }),
      col({
        id: "c4",
        user: {
          id: "u4",
          name: "Davi Reis",
          email: "davi@x.com",
          phone: "",
          lastAccess: null,
          roles: [],
        },
      }),
    ]);
    montar();
    const tabela = await screen.findByRole("table");
    await within(tabela).findByText("Carla Dias");
    const linha = (nome: string) => within(tabela).getByText(nome).closest("tr")!;
    expect(within(linha("Carla Dias")).getByText("Sem função")).toBeInTheDocument();
    expect(within(linha("Davi Reis")).getByText("Sem função")).toBeInTheDocument();
    expect(within(linha("Ana Lima")).getByText("Professor")).toBeInTheDocument();
  });

  it("⚠️ 066: inativar (api 1.16: roles []) tira a função da linha e do detalhe", async () => {
    m.changeActive.mockResolvedValue({
      actived: false,
      roles: [],
      funcaoRestaurada: false,
    });
    montar();
    const tabela = await screen.findByRole("table");
    fireEvent.click(await within(tabela).findByText("Ana Lima"));
    fireEvent.click(await screen.findByRole("button", { name: "inativar" }));

    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent("função nenhuma"),
    );
    const linha = within(tabela).getByText("Ana Lima").closest("tr")!;
    expect(within(linha).getByText("Sem função")).toBeInTheDocument();
  });

  it("⚠️ 077/03: ativa em outro cursinho → popup com os nomes, e segue inativa", async () => {
    m.mensagens = [];
    m.lista.mockResolvedValue([col({ actived: false })]);
    m.changeActive.mockRejectedValue(
      new ErroAtivaEmOutroCursinho("recusa da api", "Cursinho B"),
    );
    montar();
    const tabela = await screen.findByRole("table");
    const linha = (await within(tabela).findByText("Ana Lima")).closest("tr")!;
    const antes = linha.textContent;
    fireEvent.click(within(tabela).getByText("Ana Lima"));
    fireEvent.click(await screen.findByRole("button", { name: "ativar" }));

    const popup = await screen.findByRole("alertdialog");
    expect(popup).toHaveTextContent("Não é possível ativar");
    expect(popup).toHaveTextContent("Ana Lima");
    expect(popup).toHaveTextContent("Cursinho B");
    await waitFor(() => expect(m.mensagens).toContain("ativou: false"));
    expect(linha.textContent).toBe(antes);

    fireEvent.click(within(popup).getByRole("button", { name: "Entendi" }));
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
  });

  it("066: excluir sem perfil recomendado avisa 'Sem perfil'", async () => {
    m.mensagens = [];
    m.excluir.mockResolvedValue({ id: "c1", role: { id: null, name: "Sem perfil" } });
    montar();
    const tabela = await screen.findByRole("table");
    fireEvent.click(await within(tabela).findByText("Ana Lima"));
    fireEvent.click(await screen.findByRole("button", { name: "excluir" }));

    await waitFor(() =>
      expect(m.mensagens).toContain(
        "Colaborador excluído. Perfil depois da saída: Sem perfil.",
      ),
    );
  });

  it("066: inativo antigo com o perfil `aluno` continua 'aluno' até o 05b", async () => {
    m.lista.mockResolvedValue([
      col({
        id: "c5",
        actived: false,
        user: {
          id: "u5",
          name: "Elisa Antiga",
          email: "elisa@x.com",
          phone: "",
          lastAccess: null,
          roles: [{ id: "r-aluno", name: "aluno" }],
        },
      }),
    ]);
    montar();
    const tabela = await screen.findByRole("table");
    const linha = (await within(tabela).findByText("Elisa Antiga")).closest("tr")!;
    expect(within(linha).getByText("aluno")).toBeInTheDocument();
  });

  it("⚠️ 066/08a: trocar as funções usa o que a api devolveu — o perfil de plataforma fica na linha", async () => {
    m.atribuir.mockResolvedValue({
      roles: [
        { id: "r2", name: "Monitor" },
        { id: "p1", name: "Revisor do projeto" },
      ],
    });
    montar();
    const tabela = await screen.findByRole("table");
    fireEvent.click(await within(tabela).findByText("Ana Lima"));
    fireEvent.click(await screen.findByRole("button", { name: "trocar-funcoes" }));
    fireEvent.click(await screen.findByRole("button", { name: "salvar-r2" }));

    await waitFor(() =>
      expect(m.atribuir).toHaveBeenCalledWith("u1", ["r2"], "tk"),
    );
    const linha = within(tabela).getByText("Ana Lima").closest("tr")!;
    await waitFor(() =>
      expect(
        within(linha).getByText("Monitor, Revisor do projeto"),
      ).toBeInTheDocument(),
    );
    expect(document.querySelector("[data-modal-funcoes]")).toBeNull();
  });

  it("066/08a: erro da api fica no modal, que continua aberto", async () => {
    m.atribuir.mockRejectedValue(new Error("Só o administrador do cursinho pode atribuir uma função de administração."));
    montar();
    const tabela = await screen.findByRole("table");
    fireEvent.click(await within(tabela).findByText("Ana Lima"));
    fireEvent.click(await screen.findByRole("button", { name: "trocar-funcoes" }));
    fireEvent.click(await screen.findByRole("button", { name: "salvar-r2" }));
    expect(await screen.findByText(/Só o administrador do cursinho/)).toBeInTheDocument();
    expect(document.querySelector("[data-modal-funcoes]")).not.toBeNull();
  });

  it("Convites para todos; Nova/Editar Função só para o admin do cursinho", async () => {
    montar();
    await screen.findByRole("table");
    expect(screen.getByRole("button", { name: "Convites" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nova Função" })).toBeNull();
  });

  it("admin do cursinho vê as ações de função", async () => {
    m.permissao = { gerenciarPermissoesCursinho: true };
    montar();
    await screen.findByRole("table");
    expect(screen.getByRole("button", { name: "Nova Função" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Função" })).toBeInTheDocument();
  });

  it("busca filtra e o subtítulo mostra '1 de 2'", async () => {
    montar();
    await screen.findByRole("table");
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "bruno" } });
    await waitFor(() =>
      expect(within(screen.getByRole("table")).queryByText("Ana Lima")).toBeNull(),
    );
    expect(screen.getByText(/1 de 2/)).toBeInTheDocument();
  });

  it("aba Ex-membros", async () => {
    montar();
    await screen.findByRole("table");
    fireEvent.click(screen.getByRole("button", { name: "Ex-membros" }));
    expect(await screen.findByText("lista de ex-membros")).toBeInTheDocument();
  });
});
