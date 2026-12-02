import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ForgotForm } from "@/components/organisms/forgotForm";

/* tickets/065-01: o "Esqueci minha senha" aberto a partir da inscrição devolve o voltar ao login. */
vi.mock("@/services/auth/forgot", () => ({ Forgot: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/hooks/useToastAsync", () => ({
  useToastAsync:
    () =>
    async ({ action, onSuccess }: { action: () => Promise<unknown>; onSuccess?: () => void }) => {
      await action();
      onSuccess?.();
    },
}));
vi.mock("@/components/organisms/formSubmit", () => ({
  default: ({ onSubmit }: { onSubmit: (d: { email: string }) => void }) => (
    <button onClick={() => onSubmit({ email: "A@x.com" })}>enviar</button>
  ),
}));

function Onde() {
  const { pathname, search } = useLocation();
  return <div data-testid="onde">{pathname + search}</div>;
}

const montar = (search = "") =>
  render(
    <MemoryRouter initialEntries={[`/esqueci-minha-senha${search}`]}>
      <Routes>
        <Route
          path="/esqueci-minha-senha"
          element={<ForgotForm title="t" subtitle="s" labelSubmit="enviar" formData={[]} />}
        />
        <Route path="*" element={<Onde />} />
      </Routes>
    </MemoryRouter>,
  );

describe("ForgotForm — ?voltar= (065-01)", () => {
  it("volta ao login levando o voltar", async () => {
    montar("?voltar=%2Fcursinho%2Finscricao%2Fabc");
    fireEvent.click(screen.getByText("enviar"));
    expect((await screen.findByTestId("onde")).textContent).toBe(
      "/login?voltar=%2Fcursinho%2Finscricao%2Fabc",
    );
  });

  it("sem voltar: login simples", async () => {
    montar();
    fireEvent.click(screen.getByText("enviar"));
    expect((await screen.findByTestId("onde")).textContent).toBe("/login");
  });
});
