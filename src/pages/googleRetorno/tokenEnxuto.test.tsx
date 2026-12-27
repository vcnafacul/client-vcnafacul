import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { useAuthStore } from "@/store/auth";
import GoogleRetorno from ".";

const refreshToken = vi.hoisted(() => vi.fn());
vi.mock("@/services/auth/refresh", () => ({ refreshToken }));

it("⚠️ Google: entra com token sem dados pessoais (073/01)", async () => {
  const user = { id: "u1", email: "ana@teste.com", nickname: "Aninha" };
  const access_token = `x.${btoa(JSON.stringify({ user, roles: [], profiles: ["common"] }))}.y`;
  refreshToken.mockResolvedValue({ access_token });

  render(
    <MemoryRouter initialEntries={["/auth/google"]}>
      <GoogleRetorno />
    </MemoryRouter>,
  );

  await waitFor(() => expect(useAuthStore.getState().data.token).toBe(access_token));
  expect(useAuthStore.getState().data.user).toMatchObject(user);
  useAuthStore.getState().logout();
});
