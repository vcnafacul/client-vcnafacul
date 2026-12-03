import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import { FORMATO_DE_MOEDA, planilhaDeInscritos } from "./planilhaDeInscritos";

const inscrito = (nome: string, cadastrado_em: string, socioeconomic: unknown[]) =>
  ({ nome, cadastrado_em, socioeconomic, logs: [], documents: [] }) as unknown as XLSXStudentCourseFull;

const RENDA = "Renda da família";

const dados = [
  inscrito("Bia", "2026-12-02", [
    { questionId: "q1", question: RENDA, answer: 1234.56, format: "currency" },
    { questionId: "q2", question: "Pessoas na casa", answer: 4 },
  ]),
  inscrito("Ana", "2026-12-01", [
    { questionId: "q1", question: RENDA, answer: 0, format: "currency" },
    { questionId: "q3", question: "Benefícios", answer: ["BPC", "Bolsa Família"] },
  ]),
  // Não viu a pergunta de renda (condicional): célula vazia.
  inscrito("Caio", "2026-12-03", [{ questionId: "q2", question: "Pessoas na casa", answer: 2 }]),
];

/** A planilha como o cursinho recebe: gravada e lida de volta. */
const gravarELer = (worksheet: XLSX.WorkSheet) => {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Dados");
  const arquivo = XLSX.write(workbook, { type: "array", bookType: "xlsx" });
  return XLSX.read(arquivo, { cellNF: true }).Sheets["Dados"];
};

const coluna = (sheet: XLSX.WorkSheet, titulo: string) => {
  const area = XLSX.utils.decode_range(sheet["!ref"]!);
  for (let c = area.s.c; c <= area.e.c; c++) {
    if (sheet[XLSX.utils.encode_cell({ r: 0, c })]?.v === titulo) return c;
  }
  throw new Error(`coluna "${titulo}" não existe`);
};

describe("planilhaDeInscritos (065-04c)", () => {
  it("⚠️ a renda sai como número com formato de moeda, não como texto", () => {
    const sheet = gravarELer(planilhaDeInscritos(dados));
    const c = coluna(sheet, RENDA);

    // ordenado por data de cadastro: Ana (0), Bia (1234.56), Caio (vazio)
    const ana = sheet[XLSX.utils.encode_cell({ r: 1, c })];
    const bia = sheet[XLSX.utils.encode_cell({ r: 2, c })];
    expect(ana).toMatchObject({ t: "n", v: 0, z: FORMATO_DE_MOEDA });
    expect(bia).toMatchObject({ t: "n", v: 1234.56, z: FORMATO_DE_MOEDA });
    expect(bia.w).toBe("R$ 1,234.56"); // texto do SheetJS (en-US); o Excel usa o idioma do computador
  });

  it("quem não respondeu a renda fica com a célula vazia, sem formato", () => {
    const sheet = gravarELer(planilhaDeInscritos(dados));
    const caio = sheet[XLSX.utils.encode_cell({ r: 3, c: coluna(sheet, RENDA) })];
    expect(caio?.t).not.toBe("n");
    expect(caio?.z).not.toBe(FORMATO_DE_MOEDA);
  });

  it("as outras colunas não mudam: número sem formato, lista separada por vírgula", () => {
    const sheet = gravarELer(planilhaDeInscritos(dados));
    const pessoas = sheet[XLSX.utils.encode_cell({ r: 2, c: coluna(sheet, "Pessoas na casa") })];
    expect(pessoas).toMatchObject({ t: "n", v: 4 });
    expect(pessoas.z ?? "General").toBe("General");

    const beneficios = sheet[XLSX.utils.encode_cell({ r: 1, c: coluna(sheet, "Benefícios") })];
    expect(beneficios.v).toBe("BPC, Bolsa Família");
  });

  it("respostas antigas, sem formato: nenhuma célula ganha formato de moeda", () => {
    const antigos = [
      inscrito("Ana", "2026-11-01", [{ questionId: "q1", question: RENDA, answer: 1500 }]),
    ];
    const sheet = planilhaDeInscritos(antigos);
    const celula = sheet[XLSX.utils.encode_cell({ r: 1, c: coluna(sheet, RENDA) })];
    expect(celula).toMatchObject({ t: "n", v: 1500 });
    expect(celula.z).toBeUndefined();
  });

  it("não leva logs, documentos nem a lista crua do formulário para a planilha", () => {
    const sheet = planilhaDeInscritos(dados);
    for (const titulo of ["logs", "documents", "socioeconomic"]) {
      expect(() => coluna(sheet, titulo)).toThrow();
    }
  });
});
