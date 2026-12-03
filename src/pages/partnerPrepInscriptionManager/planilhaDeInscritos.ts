import { SocioeconomicAnswer } from "@/pages/partnerPrepInscription/data";
import { NumberFormat } from "@/types/partnerPrepForm/questionForm";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import * as XLSX from "xlsx";

/** Formato de célula de moeda: o valor continua número, para somar e filtrar. */
export const FORMATO_DE_MOEDA = '"R$" #,##0.00';

const uniqueKeysFromArrays = (...arrays: SocioeconomicAnswer[][]) => [
  ...new Set(arrays.flat().map((obj) => obj.question)),
];

/** Uma linha por inscrito, com uma coluna para cada pergunta do formulário. */
export function flattenData(data: XLSXStudentCourseFull[]) {
  const keys = uniqueKeysFromArrays(
    ...data.map((student) => student.socioeconomic),
  );
  return data.map((student) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const flattenedItem: any = { ...student };
    delete flattenedItem.logs;
    delete flattenedItem.documents;

    // Preenche as respostas socioeconômicas
    keys.forEach((question) => {
      // Encontra a resposta para a pergunta atual
      const socioItem = student.socioeconomic.find(
        (item) => item.question === question,
      );

      // Se a pergunta tiver uma resposta, coloca-a na coluna, senão deixa vazio
      if (!socioItem) flattenedItem[question] = "";
      else {
        const answer =
          typeof socioItem.answer === "object"
            ? socioItem.answer.join(", ")
            : socioItem.answer;
        flattenedItem[question] = flattenedItem[question]
          ? `${flattenedItem[question]}, ${answer}`
          : answer;
      }
    });

    // Remover o campo "socioeconomic" original se não quiser mantê-lo
    delete flattenedItem.socioeconomic;

    return flattenedItem;
  });
}

/** As perguntas respondidas em moeda (o formato vem junto da resposta, 065-04c). */
function perguntasDeMoeda(data: XLSXStudentCourseFull[]): Set<string> {
  return new Set(
    data
      .flatMap((student) => student.socioeconomic)
      .filter((item) => item.format === NumberFormat.Currency)
      .map((item) => item.question),
  );
}

/**
 * A planilha dos inscritos. A renda sai como **número com formato de moeda**
 * (tickets/065-04c), não como o texto "R$ 1.234,56": o cursinho soma e filtra.
 */
export function planilhaDeInscritos(data: XLSXStudentCourseFull[]): XLSX.WorkSheet {
  const linhas = flattenData(data);

  linhas.sort((a, b) => {
    if (a.cadastrado_em < b.cadastrado_em) return -1;
    if (a.cadastrado_em > b.cadastrado_em) return 1;
    return 0;
  });

  const worksheet = XLSX.utils.json_to_sheet(linhas);

  const moedas = perguntasDeMoeda(data);
  if (moedas.size > 0 && worksheet["!ref"]) {
    const area = XLSX.utils.decode_range(worksheet["!ref"]);
    for (let c = area.s.c; c <= area.e.c; c++) {
      const titulo = worksheet[XLSX.utils.encode_cell({ r: area.s.r, c })];
      if (!moedas.has(String(titulo?.v))) continue;
      for (let r = area.s.r + 1; r <= area.e.r; r++) {
        const celula = worksheet[XLSX.utils.encode_cell({ r, c })];
        // Só número: célula vazia (não respondeu) fica como está.
        if (celula?.t === "n") celula.z = FORMATO_DE_MOEDA;
      }
    }
  }

  return worksheet;
}
