import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getTodosOsCursinhos = vi.hoisted(() => vi.fn());
vi.mock("@/services/prepCourse/prepCourse/getPartnerPrepCourse", () => ({
  getTodosOsCursinhos,
}));
vi.mock("@/store/auth", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useAuthStore: () => ({ data: { token: "tok" } }),
}));
vi.mock("./modals/ModalShowPrepCourse", () => ({
  ModalShowPrepCourse: ({
    prepCourse,
    onChanged,
  }: {
    prepCourse: { geo: { name: string } };
    onChanged: (c: object) => void;
  }) => (
    <div data-testid="detalhe">
      {prepCourse.geo.name}
      <button
        onClick={() =>
          onChanged({ ...prepCourse, representative: null, numberMembers: 2 })
        }
      >
        ficou-sem-representante
      </button>
    </div>
  ),
}));
vi.mock("./modals/ModalCreatePrepCourse", () => ({
  ModalCreatePrepCourse: () => null,
}));

import PartnerPrepManager from ".";

const cursinho = (id: string, nome: string, cidade: string) => ({
  id,
  geo: {
    id,
    name: nome,
    city: cidade,
    state: "SP",
    category: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    phone: "",
  },
  representative: { id: "r", name: "Coord", email: "c@x.com", phone: "" },
  numberStudents: 10,
  numberMembers: 3,
  createdAt: "2025-01-10T12:00:00.000Z",
  updatedAt: "2026-01-10T12:00:00.000Z",
});

describe("Gerenciamento de Cursinho (V2)", () => {
  beforeEach(() => getTodosOsCursinhos.mockReset());

  it("lista os cursinhos e abre o detalhe do clicado", async () => {
    getTodosOsCursinhos.mockResolvedValue([
      cursinho("1", "Cursinho Esperança", "Campinas"),
      cursinho("2", "Cursinho Futuro", "Santos"),
    ]);
    render(<PartnerPrepManager />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Cursinho Futuro" }),
    );
    expect(screen.getByTestId("detalhe")).toHaveTextContent("Cursinho Futuro");
  });

  it("a busca filtra por nome ou cidade", async () => {
    getTodosOsCursinhos.mockResolvedValue([
      cursinho("1", "Cursinho Esperança", "Campinas"),
      cursinho("2", "Cursinho Futuro", "Santos"),
    ]);
    render(<PartnerPrepManager />);
    await screen.findByText("Cursinho Esperança");
    fireEvent.change(
      screen.getByPlaceholderText("Nome, cidade, UF ou coordenador"),
      {
        target: { value: "santos" },
      },
    );
    await waitFor(() =>
      expect(screen.queryByText("Cursinho Esperança")).toBeNull(),
    );
    expect(screen.getByText("Cursinho Futuro")).toBeInTheDocument();
  });

  it("cursinho sem representante aparece na lista e na busca (075/01)", async () => {
    getTodosOsCursinhos.mockResolvedValue([
      { ...cursinho("1", "Cursinho Novo", "Campinas"), representative: null },
      cursinho("2", "Cursinho Futuro", "Santos"),
    ]);
    render(<PartnerPrepManager />);
    await screen.findByText("Cursinho Novo");
    fireEvent.change(
      screen.getByPlaceholderText("Nome, cidade, UF ou coordenador"),
      { target: { value: "campinas" } },
    );
    await waitFor(() => expect(screen.queryByText("Cursinho Futuro")).toBeNull());
    expect(screen.getByText("Cursinho Novo")).toBeInTheDocument();
  });

  it("sem representante e com convite: mostra pendente ou vencido, e acha pelo e-mail (075/03)", async () => {
    const convite = (status: string) => ({
      id: "i",
      email: `${status}@x.com`,
      status,
      expiresAt: "2027-01-01T12:00:00.000Z",
      roles: [],
    });
    getTodosOsCursinhos.mockResolvedValue([
      {
        ...cursinho("1", "Cursinho Novo", "Campinas"),
        representative: null,
        representativeInvite: convite("pendente"),
      },
      {
        ...cursinho("2", "Cursinho Antigo", "Santos"),
        representative: null,
        representativeInvite: convite("expirado"),
      },
      {
        ...cursinho("3", "Cursinho Troca", "Santos"),
        representativeInvite: convite("pendente"),
      },
    ]);
    render(<PartnerPrepManager />);
    await screen.findByText("Cursinho Novo");
    const tabela = within(screen.getByRole("table"));
    expect(tabela.getAllByText("Convite pendente")).toHaveLength(1);
    expect(tabela.getByText("Convite vencido")).toBeInTheDocument();
    expect(tabela.getByText("Coord")).toBeInTheDocument();
    fireEvent.change(
      screen.getByPlaceholderText("Nome, cidade, UF ou coordenador"),
      { target: { value: "expirado@x" } },
    );
    await waitFor(() => expect(tabela.queryByText("Cursinho Novo")).toBeNull());
    expect(tabela.getByText("Cursinho Antigo")).toBeInTheDocument();
  });

  it("⚠️ mudou no detalhe: a linha e a busca pelo coordenador acompanham (077/04)", async () => {
    getTodosOsCursinhos.mockResolvedValue([
      cursinho("1", "Cursinho Futuro", "Santos"),
    ]);
    render(<PartnerPrepManager />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Cursinho Futuro" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "ficou-sem-representante" }),
    );
    const tabela = screen.getByRole("table");
    expect(within(tabela).getByText("2")).toBeInTheDocument();
    fireEvent.change(
      screen.getByPlaceholderText("Nome, cidade, UF ou coordenador"),
      { target: { value: "coord" } },
    );
    await waitFor(() =>
      expect(within(tabela).queryByText("Cursinho Futuro")).toBeNull(),
    );
  });

  it("⚠️ erro na carga mostra 'tentar de novo' (antes a lista ficava vazia calada)", async () => {
    getTodosOsCursinhos
      .mockRejectedValueOnce(new Error("rede"))
      .mockResolvedValue([cursinho("1", "Voltou", "X")]);
    render(<PartnerPrepManager />);
    fireEvent.click(await screen.findByRole("button", { name: /tentar/i }));
    expect(await screen.findByText("Voltou")).toBeInTheDocument();
  });
});
