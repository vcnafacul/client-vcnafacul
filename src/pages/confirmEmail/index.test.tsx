import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateFlow } from "@/enums/users/createFlow";
import { ConfirmEmailPage } from ".";

/*
  tickets/065-01: link de confirmação clicado de novo ("Email já validado").
  Quem se cadastrou pela inscrição vai ao login e, de lá, volta para ela.
*/
const confirmEmail = vi.hoisted(() => vi.fn());
vi.mock("@/services/auth/confirmEmail", () => ({ confirmEmail }));
const tokenLido = vi.hoisted(() => ({ user: {} as Record<string, unknown> }));
vi.mock("@/utils/jwt", () => ({ jwtDecoded: () => tokenLido }));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn() } }));
vi.mock("../../store/auth", () => ({ useAuthStore: () => ({ doAuth: vi.fn() }) }));
vi.mock("@/hooks/useToastAsync", () => ({
  useToastAsync:
    () =>
    async ({
      action,
      onSuccess,
      onError,
    }: {
      action: () => Promise<unknown>;
      onSuccess?: (r: unknown) => void;
      onError?: (e: Error) => void;
    }) => {
      try {
        onSuccess?.(await action());
      } catch (e) {
        onError?.(e as Error);
      }
    },
}));

function Onde() {
  const { pathname, search } = useLocation();
  return <div data-testid="onde">{pathname + search}</div>;
}

const montar = () =>
  render(
    <MemoryRouter initialEntries={["/confirmEmail?token=abc"]}>
      <Routes>
        <Route path="/confirmEmail" element={<ConfirmEmailPage />} />
        <Route path="*" element={<Onde />} />
      </Routes>
    </MemoryRouter>,
  );

describe("ConfirmEmailPage — Email já validado (065-01)", () => {
  beforeEach(() => {
    confirmEmail.mockRejectedValue(new Error("Email já validado"));
  });

  it("cadastro pela inscrição: login com o voltar da inscrição", async () => {
    tokenLido.user = { flow: CreateFlow.CREATE_STUDENT, inscriptionId: "insc-1" };
    montar();
    expect((await screen.findByTestId("onde")).textContent).toBe(
      "/login?voltar=%2Fcursinho%2Finscricao%2Finsc-1",
    );
  });

  it("cadastro comum: login simples", async () => {
    tokenLido.user = {};
    montar();
    expect((await screen.findByTestId("onde")).textContent).toBe("/login");
  });
});
