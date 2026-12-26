import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getUserByName, updateRepresentative, changeActive } = vi.hoisted(() => ({
  changeActive: vi.fn(),
  getUserByName: vi.fn(),
  updateRepresentative: vi.fn(),
}));
vi.mock("@/services/auth/getUserByName", () => ({ getUserByName }));
vi.mock("@/services/prepCourse/prepCourse/updateRepresentative", () => ({
  updateRepresentative,
}));
vi.mock("@/services/prepCourse/collaborator/change-active", () => ({
  changeActive,
}));
vi.mock("@/store/auth", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useAuthStore: () => ({ data: { token: "tok" } }),
}));

import { PartnerPrepCourse } from "@/types/partnerPrepCourse/partnerPrepCourse";
import { ModalShowPrepCourse } from ".";

const cursinho = (
  representative: PartnerPrepCourse["representative"],
): PartnerPrepCourse => ({
  id: "c1",
  geo: {
    id: "g",
    name: "Cursinho Novo",
    category: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "Campinas",
    state: "SP",
    phone: "",
  },
  representative,
  logo: "",
  agreement: "",
  thumbnail: "",
  numberStudents: 0,
  numberMembers: 6,
  createdAt: "2026-01-10T12:00:00.000Z",
  updatedAt: "2026-01-10T12:00:00.000Z",
});

const ana = {
  id: "u1",
  name: "Ana Lima",
  email: "ana@x.com",
  phone: "11999998888",
};

describe("Detalhe do cursinho", () => {
  beforeEach(() => {
    getUserByName.mockReset().mockResolvedValue([ana]);
    updateRepresentative.mockReset().mockResolvedValue({ ...ana, collaboratorId: "col-1" });
    changeActive.mockReset().mockResolvedValue({ actived: false, roles: [] });
  });

  it("com representante mostra nome, e-mail e telefone", () => {
    render(<ModalShowPrepCourse isOpen prepCourse={cursinho(ana)} />);
    expect(screen.getByLabelText("Coordenador")).toHaveValue("Ana Lima");
    expect(screen.getByLabelText("Email do Coordenador")).toHaveValue(
      "ana@x.com",
    );
    expect(screen.getByLabelText("Telefone do Coordenador")).toHaveValue(
      "11999998888",
    );
  });

  it("⚠️ sem representante abre com os campos vazios (075/01)", () => {
    render(<ModalShowPrepCourse isOpen prepCourse={cursinho(null)} />);
    expect(screen.getByLabelText("Nome do Cursinho")).toHaveValue(
      "Cursinho Novo",
    );
    const coordenador = screen.getByLabelText("Coordenador");
    expect(coordenador).toHaveValue("");
    expect(coordenador).toHaveAttribute("placeholder", "Sem coordenador");
    expect(screen.getByLabelText("Email do Coordenador")).toHaveValue("");
    expect(screen.getByLabelText("Telefone do Coordenador")).toHaveValue("");
  });

  it("sem representante, dá para escolher um", async () => {
    const c = cursinho(null);
    render(<ModalShowPrepCourse isOpen prepCourse={c} />);
    fireEvent.click(screen.getByRole("button", { name: "Editar informações" }));
    fireEvent.change(screen.getByLabelText("Coordenador"), {
      target: { value: "Ana" },
    });
    fireEvent.click(await screen.findByText("Ana Lima", {}, { timeout: 3000 }));
    fireEvent.click(screen.getByRole("button", { name: /salvar|atualizar/i }));
    await waitFor(() =>
      expect(updateRepresentative).toHaveBeenCalledWith("tok", "c1", "u1"),
    );
    await waitFor(() => 
      expect(c.representative).toEqual({ ...ana, collaboratorId: "col-1" }),
   );
  });

  /** tickets/077 04 */
  describe("inativar o representante", () => {
    const onChanged = vi.fn();
    const abrirEditando = (collaboratorId: string | null) => {
      const c = cursinho({ ...ana, collaboratorId });
      render(
        <ModalShowPrepCourse isOpen prepCourse={c} onChanged={onChanged} />,
      );
      expect(
        screen.queryByRole("button", { name: "Inativar representante" }),
      ).toBeNull();
      fireEvent.click(
        screen.getByRole("button", { name: "Editar informações" }),
      );
      return c;
    };

    it("avisa que o cursinho fica sem representante, inativa e limpa os campos", async () => {
      const c = abrirEditando("col-1");
      fireEvent.click(
        screen.getByRole("button", { name: "Inativar representante" }),
      );
      expect(screen.getByText(/ficará sem representante/)).toBeInTheDocument();
      expect(changeActive).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Inativar" }));
      await waitFor(() =>
        expect(changeActive).toHaveBeenCalledWith("tok", "col-1", false),
      );
      await waitFor(() => expect(c.representative).toBeNull());
      expect(onChanged).toHaveBeenCalledWith(
        expect.objectContaining({ representative: null, numberMembers: 5 }),
      );
      expect(screen.getByLabelText("Coordenador")).toHaveValue("");
    });

    it("recusado pela api: o representante continua", async () => {
      changeActive.mockRejectedValue(new Error("não pode"));
      const c = abrirEditando("col-1");
      fireEvent.click(
        screen.getByRole("button", { name: "Inativar representante" }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Inativar" }));
      await waitFor(() => expect(changeActive).toHaveBeenCalled());
      expect(c.representative?.name).toBe("Ana Lima");
      expect(screen.getByLabelText("Coordenador")).toHaveValue("Ana Lima");
    });

    it("sem vínculo ativo: não há o que inativar", () => {
      abrirEditando(null);
      expect(
        screen.queryByRole("button", { name: "Inativar representante" }),
      ).toBeNull();
    });
  });
});
