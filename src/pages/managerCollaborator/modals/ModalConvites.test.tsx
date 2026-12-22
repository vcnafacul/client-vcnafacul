import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ModalConvites } from "./ModalConvites";
import { textoDaSituacao } from "./textosDosConvites";

const svc = vi.hoisted(() => ({
  listarConvites: vi.fn(),
  criarConvite: vi.fn(),
  reenviarConvite: vi.fn(),
  trocarFuncaoDoConvite: vi.fn(),
  cancelarConvite: vi.fn(),
  // a de verdade: só lê o convite
  funcoesDoConvite: (c: { funcao: unknown; funcoes?: unknown[] }) =>
    c.funcoes?.length ? c.funcoes : [c.funcao],
}));
vi.mock("@/services/prepCourse/conviteColaborador", () => svc);
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok" } }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/lib/toast", () => ({ toast }));

const FUNCOES = [
  { id: "r-prof", name: "Professor" },
  { id: "r-mon", name: "Monitor" },
];
const convite = (over = {}) => ({
  id: "cv1",
  email: "ana@x.com",
  funcao: { id: "r-prof", nome: "Professor" },
  convidadoPor: "Carla Admin",
  situacao: "pendente",
  expiraEm: "2026-10-01T15:00:00Z",
  createdAt: "2026-09-24T12:00:00Z",
  ...over,
});

// O Dialog vai para um portal no body: as buscas por atributo partem do document.body.
const marcar = (container: HTMLElement, grupo: string, nome: string) => {
  const caixa = [
    ...container.querySelectorAll(`[data-seletor-funcoes='${grupo}'] label`),
  ].find((l) => l.textContent === nome);
  fireEvent.click(caixa!.querySelector("button")!);
};

const montar = () => ({
  ...render(<ModalConvites isOpen handleClose={vi.fn()} funcoes={FUNCOES} />),
  container: document.body,
});

describe("ModalConvites (convite 06)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    svc.listarConvites.mockResolvedValue([convite()]);
    for (const f of ["criarConvite", "reenviarConvite", "trocarFuncaoDoConvite", "cancelarConvite"] as const) {
      svc[f].mockResolvedValue({});
    }
  });

  it("lista com a situação calculada", async () => {
    const { container } = montar();

    await waitFor(() =>
      expect(container.querySelector("[data-convite='cv1']")).toBeTruthy(),
    );
    expect(container.querySelector("[data-situacao]")?.textContent).toBe(
      "Pendente — até 01/10",
    );
  });

  it("⚠️ 066/08b: convidar com DUAS funções", async () => {
    const { container } = montar();
    await waitFor(() => expect(svc.listarConvites).toHaveBeenCalled());

    fireEvent.change(container.querySelector("[data-email]")!, {
      target: { value: " nova@x.com " },
    });
    marcar(container, "novo", "Monitor");
    marcar(container, "novo", "Professor");
    expect(screen.getByText("Funções (2 de 5)")).toBeTruthy();
    fireEvent.submit(container.querySelector("[data-novo-convite]")!);

    await waitFor(() =>
      expect(svc.criarConvite).toHaveBeenCalledWith("tok", "nova@x.com", [
        "r-mon",
        "r-prof",
      ]),
    );
    // Recarrega a lista em vez de remendar o estado.
    await waitFor(() => expect(svc.listarConvites).toHaveBeenCalledTimes(2));
  });

  it("⚠️ a recusa do servidor aparece com a mensagem dele", async () => {
    svc.criarConvite.mockRejectedValue(
      new Error("Já existe um convite pendente para este email, válido até 01/10."),
    );
    const { container } = montar();
    await waitFor(() => expect(svc.listarConvites).toHaveBeenCalled());

    fireEvent.change(container.querySelector("[data-email]")!, {
      target: { value: "ana@x.com" },
    });
    marcar(container, "novo", "Professor");
    fireEvent.submit(container.querySelector("[data-novo-convite]")!);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Já existe um convite pendente para este email, válido até 01/10.",
      ),
    );
  });

  it("⚠️ reenviar avisa que o link anterior deixa de valer", async () => {
    const { container } = montar();
    const botao = await waitFor(() => {
      const b = container.querySelector("[data-reenviar='cv1']");
      expect(b).toBeTruthy();
      return b!;
    });

    expect(botao.getAttribute("aria-label")).toMatch(/anterior deixa de valer/);
    fireEvent.click(botao);

    await waitFor(() =>
      expect(svc.reenviarConvite).toHaveBeenCalledWith("tok", "cv1"),
    );
  });

  it("⚠️ cancelar pede confirmação antes", async () => {
    const { container } = montar();
    await waitFor(() =>
      expect(container.querySelector("[data-cancelar='cv1']")).toBeTruthy(),
    );

    fireEvent.click(container.querySelector("[data-cancelar='cv1']")!);
    expect(svc.cancelarConvite).not.toHaveBeenCalled();
    fireEvent.click(container.querySelector("[data-confirmar-cancelar='cv1']")!);

    await waitFor(() =>
      expect(svc.cancelarConvite).toHaveBeenCalledWith("tok", "cv1"),
    );
  });

  it("⚠️ 066/08b: sem função marcada, Convidar fica desabilitado", async () => {
    const { container } = montar();
    await waitFor(() => expect(svc.listarConvites).toHaveBeenCalled());
    fireEvent.change(container.querySelector("[data-email]")!, {
      target: { value: "nova@x.com" },
    });
    const convidar = screen.getByRole("button", { name: "Convidar" });
    expect(convidar).toHaveProperty("disabled", true);
    marcar(container, "novo", "Monitor");
    expect(convidar).toHaveProperty("disabled", false);
  });

  it("066/08b: a linha mostra todas as funções do convite", async () => {
    svc.listarConvites.mockResolvedValue([
      convite({
        funcoes: [
          { id: "r-mon", nome: "Monitor" },
          { id: "r-prof", nome: "Professor" },
        ],
      }),
    ]);
    const { container } = montar();
    await waitFor(() =>
      expect(
        container.querySelector("[data-funcoes-do-convite='cv1']")?.textContent,
      ).toBe("Monitor, Professor"),
    );
  });

  it("⚠️ 066/08b: trocar as funções do pendente — parte das atuais, exige 1", async () => {
    const { container } = montar();
    await waitFor(() =>
      expect(container.querySelector("[data-editar-funcoes='cv1']")).toBeTruthy(),
    );
    fireEvent.click(container.querySelector("[data-editar-funcoes='cv1']")!);

    const salvar = () => screen.getByRole("button", { name: "Salvar" });
    expect(screen.getByText("Funções (1 de 5)")).toBeTruthy(); // já marca a atual
    marcar(container, "cv1", "Professor"); // desmarca: nenhuma
    expect(salvar()).toHaveProperty("disabled", true);
    marcar(container, "cv1", "Monitor");
    marcar(container, "cv1", "Professor");
    fireEvent.click(salvar());

    await waitFor(() =>
      expect(svc.trocarFuncaoDoConvite).toHaveBeenCalledWith("tok", "cv1", [
        "r-mon",
        "r-prof",
      ]),
    );
    await waitFor(() =>
      expect(container.querySelector("[data-trocar-funcao='cv1']")).toBeNull(),
    );
  });

  it("066/08b: convite com função que quem está logado não pode dar não tem lápis", async () => {
    svc.listarConvites.mockResolvedValue([
      convite({
        funcoes: [
          { id: "r-admin", nome: "Administração" },
          { id: "r-prof", nome: "Professor" },
        ],
      }),
    ]);
    const { container } = montar();
    await waitFor(() =>
      expect(container.querySelector("[data-funcoes-do-convite='cv1']")).toBeTruthy(),
    );
    expect(container.querySelector("[data-editar-funcoes='cv1']")).toBeNull();
    expect(container.querySelector("[data-reenviar='cv1']")).toBeTruthy();
  });

  it("066/08b: cancelado depois de abrir a edição, a edição some", async () => {
    const { container } = montar();
    await waitFor(() =>
      expect(container.querySelector("[data-editar-funcoes='cv1']")).toBeTruthy(),
    );
    fireEvent.click(container.querySelector("[data-editar-funcoes='cv1']")!);
    expect(container.querySelector("[data-trocar-funcao='cv1']")).toBeTruthy();

    svc.listarConvites.mockResolvedValue([convite({ situacao: "cancelado" })]);
    fireEvent.click(container.querySelector("[data-cancelar='cv1']")!);
    fireEvent.click(container.querySelector("[data-confirmar-cancelar='cv1']")!);
    await waitFor(() =>
      expect(container.querySelector("[data-trocar-funcao='cv1']")).toBeNull(),
    );
  });

  it("066/08b: a troca recusada mantém a edição aberta", async () => {
    svc.trocarFuncaoDoConvite.mockRejectedValue(new Error("Função de outro cursinho"));
    const { container } = montar();
    await waitFor(() =>
      expect(container.querySelector("[data-editar-funcoes='cv1']")).toBeTruthy(),
    );
    fireEvent.click(container.querySelector("[data-editar-funcoes='cv1']")!);
    marcar(container, "cv1", "Monitor");
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Função de outro cursinho"),
    );
    expect(container.querySelector("[data-trocar-funcao='cv1']")).toBeTruthy();
  });

  it("⚠️ convite que não está pendente não tem ações", async () => {
    svc.listarConvites.mockResolvedValue([
      convite({ id: "a", situacao: "aceito" }),
      convite({ id: "b", situacao: "expirado" }),
    ]);
    const { container } = montar();
    await waitFor(() =>
      expect(container.querySelector("[data-convite='a']")).toBeTruthy(),
    );

    expect(container.querySelector("[data-reenviar]")).toBeNull();
    expect(container.querySelector("[data-cancelar]")).toBeNull();
    expect(container.querySelector("[data-editar-funcoes]")).toBeNull();
  });

  it("sem convites: estado vazio", async () => {
    svc.listarConvites.mockResolvedValue([]);
    montar();

    expect(await screen.findByText("Nenhum convite enviado ainda.")).toBeTruthy();
  });
});

describe("textoDaSituacao", () => {
  it("pendente mostra a validade no fuso de São Paulo", () => {
    // 01/10 às 01h UTC ainda é 30/09 em São Paulo.
    expect(
      textoDaSituacao({ situacao: "pendente", expiraEm: "2026-10-01T01:00:00Z" }),
    ).toBe("Pendente — até 30/09");
  });
});
