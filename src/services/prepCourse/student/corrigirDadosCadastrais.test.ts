import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/urls", () => ({
  studentCourse: "http://api/student-course",
}));
const fetchWrapper = vi.hoisted(() => vi.fn());
vi.mock("@/utils/fetchWrapper", () => ({ default: fetchWrapper }));

const { corrigirDadosCadastrais } = await import("./corrigirDadosCadastrais");
const { getStudentDetails } = await import("./getStudentDetails");

const responder = (status: number, corpo?: unknown) =>
  fetchWrapper.mockResolvedValue({ status, json: async () => corpo });

describe("detalhes e correção cadastral (068/05)", () => {
  afterEach(() => vi.clearAllMocks());

  it("detalhes vêm da rota do gestor, com o socioeconômico convertido", async () => {
    responder(200, { id: "s1", socioeconomic: '[{"question":"Renda"}]' });
    const r = await getStudentDetails("s1", "tok");
    expect(fetchWrapper.mock.calls[0][0]).toBe(
      "http://api/student-course/s1/details",
    );
    expect(r.socioeconomic).toEqual([{ question: "Renda" }]);
  });

  it("PATCH em dados-cadastrais com o corpo e devolve os detalhes", async () => {
    responder(200, { id: "s1", sobrenome: "Lima", socioeconomic: "[]" });
    const r = await corrigirDadosCadastrais(
      "s1",
      { lastName: "Lima", justificativa: "Pediu na secretaria" },
      "tok",
    );
    const [url, init] = fetchWrapper.mock.calls[0];
    expect(url).toBe("http://api/student-course/s1/dados-cadastrais");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({
      lastName: "Lima",
      justificativa: "Pediu na secretaria",
    });
    expect(r.sobrenome).toBe("Lima");
  });

  it("erro da api vira a mensagem dela", async () => {
    responder(400, { message: "Nenhuma alteração" });
    await expect(
      corrigirDadosCadastrais("s1", { justificativa: "xxxxxxxxxxx" }, "tok"),
    ).rejects.toThrow("Nenhuma alteração");
    responder(400, { message: ["CPF inválido"] });
    await expect(
      corrigirDadosCadastrais("s1", { justificativa: "xxxxxxxxxxx" }, "tok"),
    ).rejects.toThrow("CPF inválido");
  });
});
