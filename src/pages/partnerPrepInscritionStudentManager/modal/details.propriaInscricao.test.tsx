import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import { Details } from "./details";

vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok" } }),
}));

/*
  tickets/065-02: no "Ver detalhes" do estudante, a api devolve só os dados da
  própria inscrição — sem documentos, logs, foto nem convocação. O modal abre
  com isso, nas abas Detalhes e Formulário.
*/
const propriaInscricao = {
  id: "s1",
  cadastrado_em: "2026-12-01T12:00:00.000Z",
  status: "Inscrito",
  email: "ana@x.com",
  cpf: "123.456.789-09",
  uf: "SP",
  telefone_emergencia: "(16) 99999-0000",
  socioeconomic: [{ question: "Renda familiar", answer: "1000" }],
  whatsapp: "(16) 98888-0000",
  nome: "Ana",
  sobrenome: "Souza",
  nome_social: "",
  usar_nome_social: false,
  data_nascimento: "2008-05-10T12:00:00.000Z",
  genero: "Feminino",
  telefone: "(16) 97777-0000",
  bairro: "Centro",
  rua: "Rua A",
  numero: 10,
  complemento: "",
  CEP: "13560-000",
  cidade: "São Carlos",
  estado: "SP",
  nome_guardiao_legal: "",
  telefone_guardiao_legal: "",
  rg_guardiao_legal: "",
  uf_guardiao_legal: "",
  cpf_guardiao_legal: "",
  parentesco_guardiao_legal: "",
  data_convocacao: null,
  data_limite_convocacao: null,
} as unknown as XLSXStudentCourseFull;

describe("Details — própria inscrição (065-02)", () => {
  it("abre só com os dados que a rota do estudante devolve", () => {
    render(
      <Details
        student={propriaInscricao}
        handleClose={() => {}}
        disableDocuments
        disableLogs
      />,
    );

    expect(screen.getByText("Ana Souza")).toBeTruthy();
    expect(screen.getByText("ana@x.com")).toBeTruthy();
    expect(screen.getByText("123.456.789-09")).toBeTruthy();
    expect(screen.queryByText("Documentos")).toBeNull();
    expect(screen.queryByText("Logs")).toBeNull();
  });
});
