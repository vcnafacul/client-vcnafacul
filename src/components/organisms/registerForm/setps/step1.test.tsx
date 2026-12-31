import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Step1 from "./step1";

vi.mock("@/services/auth/validNewEmail", () => ({
  validNewEmail: vi.fn().mockResolvedValue(undefined),
}));

describe("Step1 — email travado (convite 05)", () => {
  it("⚠️ com convite, o email aparece como texto — não há campo para trocar", () => {
    const { container } = render(
      <Step1 updateData={vi.fn()} dataUser={{} as never} emailTravado="ana@x.com" />,
    );

    expect(container.querySelector("[data-email-travado]")?.textContent).toContain(
      "ana@x.com",
    );
    expect(container.querySelector("#email")).toBeNull();
  });

  it("sem convite, o campo de email de sempre", () => {
    const { container } = render(
      <Step1 updateData={vi.fn()} dataUser={{} as never} />,
    );

    expect(container.querySelector("[data-email-travado]")).toBeNull();
    expect(container.querySelector("#email")).toBeTruthy();
  });
});

describe("Step1 — email inválido (tickets/088)", () => {
  it("⚠️ a mensagem sai em português e o cadastro não avança", async () => {
    const updateData = vi.fn();
    const { container } = render(
      <Step1 updateData={updateData} dataUser={{} as never} />,
    );
    fireEvent.change(container.querySelector("#email")!, {
      target: { value: "teste@" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    expect(await screen.findByText("Por favor, insira um email válido")).toBeTruthy();
    expect(screen.queryByText(/must be/)).toBeNull();
    expect(updateData).not.toHaveBeenCalled();
  });
});
