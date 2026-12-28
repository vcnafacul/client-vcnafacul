import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import EssayResult from "../essayResult";
import EssayViewDetail from ".";
import ReviewSingle from "./ReviewSingle";

const review = vi.hoisted(() => ({
  id: "r1",
  reviewType: "HUMAN",
  reviewer: { id: "u1", name: "Bia Lima", email: "bia@x.com" },
  totalScore: 800,
  createdAt: "2026-09-02T12:00:00.000Z",
  highlightedExcerpts: [],
}));
vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "t" } }),
}));
vi.mock("@/services/essay", () => ({
  getEssayById: vi.fn(async () => ({
    id: "e1",
    title: "Redação",
    text: "texto",
    inputType: "TYPED",
    status: "REVIEWED",
    theme: { title: "Tema A" },
    reviews: [review],
  })),
  getEssayReviews: vi.fn(async () => [review]),
  downloadEssayImage: vi.fn(),
}));

/** O nome vem pronto da api: colaborador do cursinho ou apelido (tickets/073, 07b). */
describe("nome de quem revisou a redação", () => {
  it.each([
    ["resultado do aluno", <EssayResult />, "Revisão de Bia Lima"],
    ["lista de revisões", <EssayViewDetail />, "Bia Lima"],
    ["revisão aberta", <ReviewSingle />, "Revisão de Bia Lima"],
  ])("%s", async (_, tela, esperado) => {
    render(
      <MemoryRouter initialEntries={["/e1/r1"]}>
        <Routes>
          <Route path="/:id/:reviewId" element={tela} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(esperado)).toBeInTheDocument();
  });
});
