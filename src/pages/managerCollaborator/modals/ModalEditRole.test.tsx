import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/services/prepCourse/getRoles", () => ({
  getRoles: vi.fn().mockResolvedValue([
    { id: "r1", name: "Coordenação", gerenciarTurmas: true },
  ]),
}));
vi.mock("@/services/roles/getPermissionsHierarchy", () => ({
  getPermissionsHierarchy: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/store/auth", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useAuthStore: () => ({ data: { token: "tok" } }),
}));

import ModalEditRole from "./ModalEditRole";

/** tickets/077 04 */
describe("Editar função usada pelo representante", () => {
  it("⚠️ protegida: não salva e diz a quem pedir", async () => {
    render(<ModalEditRole isOpen funcoesDoRepresentante={["r1"]} />);
    expect(
      await screen.findByText("Esta função é do representante do cursinho"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });

  it("outra função: edita como antes", async () => {
    render(<ModalEditRole isOpen funcoesDoRepresentante={["r2"]} />);
    await screen.findByText("Coordenação");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(
      screen.queryByText("Esta função é do representante do cursinho"),
    ).toBeNull();
  });
});
