import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashRoles from ".";
import { DEBOUNCE_BUSCA_MS } from "@/components/dashV2";
import { escolherOpcao } from "@/test/radix";

const getUsersRole = vi.hoisted(() => vi.fn());
vi.mock("../../services/roles/getUsersRole", () => ({ getUsersRole }));
vi.mock("../../services/roles/getRoles", () => ({
  getRoles: vi.fn().mockResolvedValue({
    data: [
      { id: "r1", name: "aluno" },
      { id: "r2", name: "professor" },
    ],
  }),
}));
const updateUserRole = vi.hoisted(() => vi.fn());
vi.mock("../../services/roles/updateUserRole", () => ({ updateUserRole }));
vi.mock("../../services/roles/getResumoDoUsuario", () => ({
  getResumoDoUsuario: vi.fn().mockResolvedValue({
    conta: { id: "u1", nome: "Maria da Silva", email: "resumo@x.com", funcao: null },
    colaborador: null,
    estudante: { atual: [], historico: [] },
  }),
}));
vi.mock("@/services/prepCourse/prepCourse/getPartnerPrepCourse", () => ({
  default: vi.fn().mockResolvedValue({
    data: [
      { id: "c2", geo: { name: "Zeta Cursinho" } },
      { id: "c1", geo: { name: "Alfa Cursinho" } },
    ],
  }),
}));
vi.mock("../../store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok" } }),
}));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// A troca de função não interessa aqui — só se abre, e salva "r2".
vi.mock("./modals/ModalRole", () => ({
  default: ({
    isOpen,
    updateUserRole,
  }: {
    isOpen: boolean;
    updateUserRole: (ids: string[]) => Promise<void>;
  }) =>
    isOpen ? (
      <div data-modal-role>
        <button onClick={() => updateUserRole(["r2"])}>salvar-r2</button>
      </div>
    ) : null,
}));

const usuario = (id: string, over: Record<string, unknown> = {}) => ({
  user: {
    id,
    firstName: "Maria",
    lastName: "da Silva",
    email: `${id}@x.com`,
    phone: "",
    createdAt: "2026-01-10T12:00:00Z",
    lastAccess: "2026-09-20T12:00:00Z",
    useSocialName: false,
    ...over,
  },
  roleId: "r1",
  roleName: "aluno",
});

const campo = () =>
  document.querySelector("input[type='search']") as HTMLInputElement;

describe("DashRoles no DashListTemplate (usuários 03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUsersRole.mockResolvedValue({ data: [usuario("u1")], totalItems: 1 });
  });

  it("⚠️ não traz nada de início — e o vazio convida a buscar", async () => {
    render(<DashRoles />);

    expect(
      await screen.findByText("Busque por nome, sobrenome ou email."),
    ).toBeTruthy();
    expect(getUsersRole).not.toHaveBeenCalled();
  });

  it("⚠️ Enter busca com o texto do campo, com o teto de 1000", async () => {
    render(<DashRoles />);

    fireEvent.change(campo(), { target: { value: "Maria Silva" } });
    fireEvent.keyDown(campo(), { key: "Enter" });

    await waitFor(() =>
      expect(getUsersRole).toHaveBeenCalledWith("tok", 1, 1000, "Maria Silva", "", ""),
    );
    expect(await screen.findByText("u1@x.com")).toBeTruthy();
  });

  it("mostra o nome social quando a pessoa pediu", async () => {
    getUsersRole.mockResolvedValue({
      data: [usuario("u2", { firstName: "Carlos", socialName: "Carla", useSocialName: true, lastName: "Souza" })],
      totalItems: 1,
    });
    render(<DashRoles />);

    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));

    expect(await screen.findByText("Carla Souza")).toBeTruthy();
  });

  it("depois de uma busca sem resultado, diz que não achou", async () => {
    getUsersRole.mockResolvedValue({ data: [], totalItems: 0 });
    render(<DashRoles />);

    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));

    expect(
      await screen.findByText("Nenhum usuário encontrado para esta busca."),
    ).toBeTruthy();
  });

  it("⚠️ passou do teto: avisa, em vez de cortar calado", async () => {
    getUsersRole.mockResolvedValue({ data: [usuario("u1")], totalItems: 1500 });
    const { container } = render(<DashRoles />);

    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));

    await waitFor(() =>
      expect(container.querySelector("[data-aviso-limite]")?.textContent).toMatch(
        /Mostrando 1 de 1500/,
      ),
    );
  });

  it("as ações de antes continuam", () => {
    render(<DashRoles />);

    for (const acao of ["Buscar", "Nova Função", "Editar Funções", "Enviar Email"]) {
      expect(screen.getByRole("button", { name: acao })).toBeTruthy();
    }
  });

  it("⚠️ clicar no usuário abre o modal do usuário, não a troca de função (card 05)", async () => {
    const { container } = render(<DashRoles />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));

    fireEvent.click(await screen.findByText("u1@x.com"));

    expect(await screen.findByText("resumo@x.com")).toBeTruthy();
    expect(container.querySelector("[data-modal-role]")).toBeNull();
  });

  it("⚠️ 'Alterar função' abre a troca; ao salvar, a seção muda e o modal fica", async () => {
    updateUserRole.mockResolvedValue({
      roles: [{ id: "r2", name: "professor" }],
    });
    const { container } = render(<DashRoles />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    fireEvent.click(await screen.findByText("u1@x.com"));
    await screen.findByText("resumo@x.com");

    fireEvent.click(screen.getByRole("button", { name: "Alterar função" }));
    fireEvent.click(await screen.findByText("salvar-r2"));

    await waitFor(() =>
      expect(container.querySelector("[data-modal-role]")).toBeNull(),
    );
    expect(updateUserRole).toHaveBeenCalledWith("u1", ["r2"], "tok");
    expect(
      document.querySelector("[data-secao='funcao']")?.textContent,
    ).toMatch(/professor/);
    expect(screen.getByText("resumo@x.com")).toBeTruthy();
  });

  it("⚠️ 066/08a: a troca de plataforma mantém a função de cursinho na linha (usa o que a api devolveu)", async () => {
    updateUserRole.mockResolvedValue({
      roles: [
        { id: "c1", name: "Professor do cursinho" },
        { id: "r2", name: "professor" },
      ],
    });
    getUsersRole.mockResolvedValue({
      data: [
        {
          ...usuario("u1"),
          roleId: "c1",
          roleName: "Professor do cursinho",
          roles: [{ id: "c1", name: "Professor do cursinho" }],
        },
      ],
      totalItems: 1,
    });
    const { container } = render(<DashRoles />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    fireEvent.click(await screen.findByText("u1@x.com"));
    await screen.findByText("resumo@x.com");
    fireEvent.click(screen.getByRole("button", { name: "Alterar função" }));
    fireEvent.click(await screen.findByText("salvar-r2"));
    await waitFor(() =>
      expect(container.querySelector("[data-modal-role]")).toBeNull(),
    );
    expect(
      document.querySelector("[data-secao='funcao']")?.textContent,
    ).toMatch(/Professor do cursinho, professor/);
  });

  it("066: dar perfil a quem não tinha troca 'Aluno (sem perfil)' pelo novo na linha e no modal", async () => {
    updateUserRole.mockResolvedValue({
      roles: [{ id: "r2", name: "professor" }],
    });
    getUsersRole.mockResolvedValue({
      data: [{ ...usuario("u1"), roleId: null, roleName: "", roles: [] }],
      totalItems: 1,
    });
    const { container } = render(<DashRoles />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    fireEvent.click(await screen.findByText("u1@x.com"));
    await screen.findByText("resumo@x.com");
    expect(
      document.querySelector("[data-secao='funcao']")?.textContent,
    ).toMatch(/Aluno \(sem perfil\)/);

    fireEvent.click(screen.getByRole("button", { name: "Alterar função" }));
    fireEvent.click(await screen.findByText("salvar-r2"));
    await waitFor(() =>
      expect(container.querySelector("[data-modal-role]")).toBeNull(),
    );

    const secao = document.querySelector("[data-secao='funcao']")?.textContent;
    expect(secao).toMatch(/professor/);
    expect(secao).not.toMatch(/sem perfil/);
    expect(screen.queryAllByText("Aluno (sem perfil)")).toHaveLength(0);
  });

  describe("filtro por cursinho (usuários 06)", () => {
    const selectCursinho = async () =>
      await screen.findByRole("combobox", { name: "Cursinho" });

    it("lista os cursinhos em ordem, com 'todos' primeiro", async () => {
      render(<DashRoles />);
      fireEvent.keyDown(await selectCursinho(), { key: "Enter" });
      const opcoes = screen.getAllByRole("option").map((o) => o.textContent);

      expect(opcoes).toEqual(["Todos os cursinhos", "Alfa Cursinho", "Zeta Cursinho"]);
    });

    it("⚠️ escolher o cursinho já busca, mesmo sem nome — e mostra a coluna Ativo", async () => {
      getUsersRole.mockResolvedValue({
        data: [
          { ...usuario("u1"), colaborador: { ativo: true } },
          { ...usuario("u2"), colaborador: { ativo: false } },
        ],
        totalItems: 2,
      });
      render(<DashRoles />);

      escolherOpcao(await selectCursinho(), "Alfa Cursinho");

      await waitFor(() =>
        expect(getUsersRole).toHaveBeenCalledWith("tok", 1, 1000, "", "", "c1"),
      );
      expect(await screen.findByText("u2@x.com")).toBeTruthy();
      expect(screen.getAllByText("Ativo").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Sim").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Não").length).toBeGreaterThan(0);
    });

    it("combina com o nome digitado e com a função", async () => {
      render(<DashRoles />);
      fireEvent.change(campo(), { target: { value: "Maria" } });
      // O campo do V2 entrega o texto depois do debounce.
      await new Promise((r) => setTimeout(r, DEBOUNCE_BUSCA_MS + 50));
      escolherOpcao(await screen.findByRole("combobox", { name: "Perfil" }), "professor");

      escolherOpcao(await selectCursinho(), "Zeta Cursinho");

      await waitFor(() =>
        expect(getUsersRole).toHaveBeenLastCalledWith("tok", 1, 1000, "Maria", "r2", "c2"),
      );
    });

    it("sem o filtro, sem a coluna Ativo", async () => {
      render(<DashRoles />);
      fireEvent.click(screen.getByRole("button", { name: "Buscar" }));

      await screen.findByText("u1@x.com");
      expect(screen.queryByText("Ativo")).toBeNull();
    });

    it("voltar para 'todos' antes de ter buscado não traz nada", async () => {
      render(<DashRoles />);

      escolherOpcao(await selectCursinho(), "Todos os cursinhos");

      expect(getUsersRole).not.toHaveBeenCalled();
    });
  });

  describe("sem perfil (tickets/066 06)", () => {
    it("a coluna Função lê `roles`: sem perfil, aluno e dois perfis", async () => {
      getUsersRole.mockResolvedValue({
        data: [
          { ...usuario("u1"), roleId: null, roleName: "", roles: [] },
          { ...usuario("u2"), roles: [{ id: "r1", name: "aluno" }] },
          {
            ...usuario("u3"),
            roleId: "r2",
            roleName: "professor",
            roles: [
              { id: "r2", name: "professor" },
              { id: "r3", name: "revisor" },
            ],
          },
        ],
        totalItems: 3,
      });
      render(<DashRoles />);
      fireEvent.click(screen.getByRole("button", { name: "Buscar" }));

      expect(await screen.findByText("Aluno (sem perfil)")).toBeTruthy();
      expect(screen.getByText("aluno")).toBeTruthy();
      expect(screen.getByText("professor, revisor")).toBeTruthy();
    });

    it("o filtro de perfil tem 'Sem perfil', que busca com roleId=sem-perfil", async () => {
      render(<DashRoles />);
      escolherOpcao(
        await screen.findByRole("combobox", { name: "Perfil" }),
        "Sem perfil",
      );
      fireEvent.click(screen.getByRole("button", { name: "Buscar" }));

      await waitFor(() =>
        expect(getUsersRole).toHaveBeenLastCalledWith("tok", 1, 1000, "", "sem-perfil", ""),
      );
    });
  });
});
