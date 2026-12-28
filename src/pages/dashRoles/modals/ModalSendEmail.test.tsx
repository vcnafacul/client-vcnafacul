import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ModalSendEmail from "./ModalSendEmail";

const getUserByName = vi.hoisted(() => vi.fn());
vi.mock("@/services/auth/getUserByName", () => ({ getUserByName }));
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok" } }),
}));

describe("ModalSendEmail: busca por e-mail (073/07b)", () => {
  it("apara o termo e mostra o e-mail de quem foi escolhido (o apelido se repete)", async () => {
    getUserByName.mockResolvedValue([
      { id: "1", name: "Maria", email: "maria.a@x.com" },
      { id: "2", name: "Maria", email: "maria.b@x.com" },
    ]);
    render(<ModalSendEmail isOpen handleClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("checkbox"));
    const buscar = () =>
      fireEvent.change(screen.getByLabelText("Buscar Usuários"), {
        target: { value: " maria " },
      });

    buscar();
    fireEvent.click(await screen.findByRole("button", { name: /maria\.a@/ }));
    expect(getUserByName).toHaveBeenCalledWith("tok", "maria");
    buscar();
    fireEvent.click(await screen.findByRole("button", { name: /maria\.b@/ }));

    expect(screen.getByText("Maria · maria.b@x.com")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tirar maria.a@x.com" }));
    expect(screen.queryByText("Maria · maria.a@x.com")).toBeNull();
    expect(screen.getByText("Maria · maria.b@x.com")).toBeInTheDocument();
  });
});
