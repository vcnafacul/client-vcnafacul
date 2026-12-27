import { fireEvent, render, screen } from "@testing-library/react";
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
    // tickets/073 10: a api antiga ainda pode mandar o gênero; a tela não mostra
    expect(screen.queryByText(/Gênero|Feminino/)).toBeNull();
    expect(screen.getByText("ana@x.com")).toBeTruthy();
    expect(screen.getByText("123.456.789-09")).toBeTruthy();
    expect(screen.queryByText("Documentos")).toBeNull();
    expect(screen.queryByText("Logs")).toBeNull();
  });
});

describe("Details — resposta com formato (065-04c)", () => {
  const abrirFormulario = (socioeconomic: unknown[]) => {
    render(
      <Details
        student={{ ...propriaInscricao, socioeconomic } as unknown as XLSXStudentCourseFull}
        handleClose={() => {}}
        disableDocuments
        disableLogs
      />,
    );
    const aba = screen.getByRole("tab", { name: /Formulário/ });
    // Tabs do Radix trocam no mouseDown
    fireEvent.mouseDown(aba);
    fireEvent.click(aba);
  };

  it("⚠️ renda em moeda aparece como R$ 1.234,56, e decimal com vírgula", () => {
    abrirFormulario([
      { question: "Renda da família", answer: 1234.56, format: "currency" },
      { question: "Média", answer: 7.5, format: "decimal" },
      { question: "Pessoas na casa", answer: 4 },
    ]);

    expect(screen.getByText("R$ 1.234,56")).toBeTruthy();
    expect(screen.getByText("7,5")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
  });

  it("resposta antiga, sem formato, continua como número cru", () => {
    abrirFormulario([{ question: "Renda da família", answer: 1234.56 }]);

    expect(screen.getByText("1234.56")).toBeTruthy();
  });
});
