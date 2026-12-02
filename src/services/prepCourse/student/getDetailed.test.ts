import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/urls", () => ({
  registrationMonitoring: "http://api/student-course/registration-monitoring",
}));

const fetchWrapper = vi.hoisted(() => vi.fn());
vi.mock("@/utils/fetchWrapper", () => ({ default: fetchWrapper }));

const { getDetailed } = await import("./getDetailed");

const responder = (status: number, corpo?: unknown) => {
  fetchWrapper.mockResolvedValue({ status, json: async () => corpo });
  return fetchWrapper;
};

/**
 * tickets/065-02: o "Ver detalhes" do estudante usava a rota do gestor
 * (`:id/details`) e levava 403. Agora usa a rota da própria inscrição.
 */
describe("getDetailed", () => {
  afterEach(() => vi.clearAllMocks());

  it("busca na rota da própria inscrição, não na do gestor", async () => {
    const fetchFalso = responder(200, { id: "s1", socioeconomic: "[]" });

    await getDetailed("s1", "tok");

    expect(fetchFalso.mock.calls[0][0]).toBe(
      "http://api/student-course/registration-monitoring/s1",
    );
  });

  it("converte o socioeconômico e não inventa datas de convocação", async () => {
    responder(200, {
      id: "s1",
      nome: "Ana",
      socioeconomic: JSON.stringify([{ question: "Renda", answer: "1000" }]),
    });

    const detalhes = await getDetailed("s1", "tok");

    expect(detalhes.nome).toBe("Ana");
    expect(detalhes.socioeconomic).toEqual([{ question: "Renda", answer: "1000" }]);
    expect(detalhes.data_convocacao).toBeNull();
    expect(detalhes.data_limite_convocacao).toBeNull();
  });

  it("erro: mensagem que diz o que fazer", async () => {
    responder(404, { message: "Inscrição não encontrada" });

    await expect(getDetailed("s1", "tok")).rejects.toThrow(
      "Não foi possível abrir os detalhes desta inscrição. Tente de novo em instantes.",
    );
  });
});
