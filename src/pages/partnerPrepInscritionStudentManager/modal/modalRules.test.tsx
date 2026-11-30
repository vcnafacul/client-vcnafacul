import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok" } }),
}));
vi.mock("react-toastify", () => ({
  toast: Object.assign(vi.fn(() => "id"), {
    success: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    update: vi.fn(),
    dismiss: vi.fn(),
    loading: vi.fn(() => "id"),
  }),
}));

const updateRule = vi.fn();
vi.mock("@/services/partnerPrepForm/updateRule", () => ({
  updateRule: (...args: unknown[]) => updateRule(...args),
}));

const regra = (id: string, name: string, active?: boolean) => ({
  _id: id,
  name,
  description: "d",
  type: "Score",
  strategy: "PerOption",
  question: { _id: `q-${id}`, text: `Pergunta ${name}` },
  config: { points: { A: 1 } },
  weight: 1,
  ...(active === undefined ? {} : { active }),
  createdAt: "2026-11-01T00:00:00Z",
});

const getRuleSetByInscription = vi.fn();
vi.mock("@/services/partnerPrepForm/getRuleSetByInscription", () => ({
  getRuleSetByInscription: (...args: unknown[]) => getRuleSetByInscription(...args),
}));

import { ModalRules } from "./modalRules";

const abrir = async (scoringRules: unknown[]) => {
  getRuleSetByInscription.mockResolvedValue({
    _id: "rs1",
    name: "rs",
    form: { _id: "f1", name: "f", inscriptionId: "i1", sections: [] },
    scoringRules,
    tieBreakerRules: [],
    lastRanking: null,
    lastRankingAt: null,
    createdAt: "2026-11-01T00:00:00Z",
  });
  render(<ModalRules isOpen handleClose={vi.fn()} inscriptionId="i1" students={[]} />);
  await screen.findByRole("heading", { name: /Regras \(/ });
};

describe("ModalRules — regra ativa (tickets/064, card 01)", () => {
  beforeEach(() => {
    updateRule.mockReset();
    getRuleSetByInscription.mockReset();
  });

  it("regra inativa aparece com o selo e a chave desligada; regra sem o campo conta como ativa", async () => {
    await abrir([regra("r1", "Renda"), regra("r2", "Escola", false)]);

    expect(screen.getByRole("switch", { name: "Regra Renda ativa" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "Regra Escola ativa" })).not.toBeChecked();
    expect(screen.getAllByText("Inativa")).toHaveLength(1);
  });

  it("desligar a chave grava active: false e mostra a regra como inativa", async () => {
    updateRule.mockResolvedValue(undefined);
    await abrir([regra("r1", "Renda", true), regra("r2", "Escola", true)]);

    await act(async () => {
      fireEvent.click(screen.getByRole("switch", { name: "Regra Escola ativa" }));
    });

    await waitFor(() => expect(updateRule).toHaveBeenCalledWith("r2", { active: false }, "tok"));
    await waitFor(() =>
      expect(screen.getByRole("switch", { name: "Regra Escola ativa" })).not.toBeChecked(),
    );
    expect(screen.getByText("Inativa")).toBeInTheDocument();
  });

  it("sem regra de pontuação ativa, Executar Ranking fica desabilitado", async () => {
    await abrir([regra("r1", "Renda", false)]);
    expect(screen.getByRole("button", { name: /Executar Ranking/ })).toBeDisabled();
  });
});
