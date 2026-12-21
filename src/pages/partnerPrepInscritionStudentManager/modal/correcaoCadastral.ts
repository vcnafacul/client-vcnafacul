import { Roles } from "@/enums/roles/roles";
import { Mascaras, SEM_MASCARA } from "@/hooks/useDadosSensiveis";
import { CorrecaoCadastral } from "@/services/prepCourse/student/corrigirDadosCadastrais";
import { StudentsDtoOutput } from "@/types/partnerPrepCourse/StudentsEnrolled";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import { validateCPF } from "validations-br";

/**
 * Regras da correção cadastral feita pelo cursinho (tickets/068 05). Ficam
 * fora do componente para o teste chegar nelas sem montar o modal.
 */
export interface ValoresDaCorrecao {
  nome: string;
  sobrenome: string;
  nascimento: Date | undefined;
  nomeSocial: string;
  usarNomeSocial: boolean;
  /** Vazio = não muda (a api pode ter mandado o CPF mascarado). */
  cpf: string;
  responsavel: {
    nome: string;
    /** Vazio = não muda (o CPF do responsável sempre chega mascarado). */
    cpf: string;
    telefone: string;
    parentesco: string;
  };
}

export const JUSTIFICATIVA_MINIMA = 10;

const mascarado = (v?: string | null) => !!v && v.includes("*");
const digitos = (v: string) => v.replace(/\D/g, "");

/**
 * O nascimento é um dia do calendário. A correção grava ao meio-dia UTC e a
 * inscrição à meia-noite do navegador (02:00–05:00 UTC no Brasil): lidas pelas
 * partes UTC, as duas dão o dia certo.
 */
export function diaDoNascimento(valor: unknown): Date | undefined {
  if (!valor) return undefined;
  const d = new Date(valor as string);
  if (Number.isNaN(d.getTime())) return undefined;
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** AAAA-MM-DD do dia escolhido no calendário (data local). */
export function paraIsoDoDia(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function ehMenor(nascimento: Date, hoje = new Date()): boolean {
  const dezoito = new Date(nascimento);
  dezoito.setFullYear(dezoito.getFullYear() + 18);
  return dezoito > hoje;
}

export function temResponsavel(student: XLSXStudentCourseFull): boolean {
  return !!student.nome_guardiao_legal;
}

/**
 * O CPF começa vazio quando a tela não o mostra inteiro: mascarado pela api
 * (sem Gerenciar Processo Seletivo) ou pelo "ocultar dados sensíveis".
 */
export function valoresIniciais(
  student: XLSXStudentCourseFull,
  mascarar: Mascaras = SEM_MASCARA,
): ValoresDaCorrecao {
  const cpfVisivel =
    !mascarado(student.cpf) && mascarar.cpf(student.cpf) === student.cpf;
  return {
    nome: student.nome ?? "",
    sobrenome: student.sobrenome ?? "",
    nascimento: diaDoNascimento(student.data_nascimento),
    nomeSocial: student.nome_social ?? "",
    usarNomeSocial: !!student.usar_nome_social,
    cpf: cpfVisivel ? (student.cpf ?? "") : "",
    responsavel: {
      nome: student.nome_guardiao_legal ?? "",
      cpf: "",
      telefone: "",
      parentesco: "",
    },
  };
}

/**
 * A data nova torna menor quem não tem responsável: aí o responsável é
 * obrigatório, com os 4 campos (mesma regra da api).
 */
export function precisaCriarResponsavel(
  student: XLSXStudentCourseFull,
  valores: ValoresDaCorrecao,
): boolean {
  const antes = diaDoNascimento(student.data_nascimento);
  const depois = valores.nascimento;
  if (temResponsavel(student) || !depois) return false;
  const mudou = !antes || paraIsoDoDia(antes) !== paraIsoDoDia(depois);
  return mudou && ehMenor(depois) && !(antes && ehMenor(antes));
}

export interface ResultadoDaCorrecao {
  /** Só os campos que mudaram (sem a justificativa). */
  correcao: Omit<CorrecaoCadastral, "justificativa">;
  erros: Partial<Record<string, string>>;
  mudouCpf: boolean;
  nadaMudou: boolean;
}

/**
 * O CPF digitado é o que já está gravado? Com o CPF completo, compara tudo;
 * mascarado pela api (`***.***.789-09`), compara os 5 dígitos que aparecem —
 * é o melhor que o client sabe, e evita o aviso de "CPF vai mudar" e o 400
 * "Nenhuma alteração" para quem só redigitou o mesmo CPF.
 */
function mesmoCpf(digitado: string, atual?: string | null): boolean {
  if (!atual) return false;
  const d = digitos(digitado);
  if (!mascarado(atual)) return d === digitos(atual);
  const visiveis = digitos(atual);
  return visiveis.length > 0 && d.endsWith(visiveis);
}

export function montarCorrecao(
  student: XLSXStudentCourseFull,
  valores: ValoresDaCorrecao,
): ResultadoDaCorrecao {
  const inicial = valoresIniciais(student);
  const erros: Partial<Record<string, string>> = {};
  const correcao: ResultadoDaCorrecao["correcao"] = {};

  const nome = valores.nome.trim();
  const sobrenome = valores.sobrenome.trim();
  const nomeSocial = valores.nomeSocial.trim();
  if (!nome) erros.nome = "Informe o nome";
  if (!sobrenome) erros.sobrenome = "Informe o sobrenome";
  if (nome && nome !== inicial.nome) correcao.firstName = nome;
  if (sobrenome && sobrenome !== inicial.sobrenome)
    correcao.lastName = sobrenome;
  if (nomeSocial !== inicial.nomeSocial && nomeSocial)
    correcao.socialName = nomeSocial;
  if (valores.usarNomeSocial !== inicial.usarNomeSocial)
    correcao.useSocialName = valores.usarNomeSocial;
  if (valores.usarNomeSocial && !nomeSocial)
    erros.nomeSocial = "Para usar o nome social, preencha o nome social";

  if (!valores.nascimento) {
    erros.nascimento = "Informe a data de nascimento";
  } else if (valores.nascimento > new Date()) {
    erros.nascimento = "A data de nascimento precisa estar no passado";
  } else if (
    !inicial.nascimento ||
    paraIsoDoDia(valores.nascimento) !== paraIsoDoDia(inicial.nascimento)
  ) {
    correcao.birthday = paraIsoDoDia(valores.nascimento);
  }

  const cpf = valores.cpf.trim();
  let mudouCpf = false;
  if (cpf && !mesmoCpf(cpf, student.cpf)) {
    if (!validateCPF(cpf)) erros.cpf = "CPF inválido";
    else {
      correcao.cpf = cpf;
      mudouCpf = true;
    }
  }

  const r = valores.responsavel;
  const responsavel: NonNullable<CorrecaoCadastral["legalGuardian"]> = {};
  const nomeResp = r.nome.trim();
  const cpfResp = r.cpf.trim();
  if (precisaCriarResponsavel(student, valores)) {
    if (!nomeResp) erros["responsavel.nome"] = "Informe o nome do responsável";
    if (!cpfResp) erros["responsavel.cpf"] = "Informe o CPF do responsável";
    if (!r.telefone.trim())
      erros["responsavel.telefone"] = "Informe o telefone do responsável";
    if (!r.parentesco.trim())
      erros["responsavel.parentesco"] = "Informe o parentesco";
    Object.assign(responsavel, {
      fullName: nomeResp,
      cpf: cpfResp,
      phone: r.telefone.trim(),
      family_relationship: r.parentesco.trim(),
    });
  } else if (temResponsavel(student)) {
    if (!nomeResp) erros["responsavel.nome"] = "Informe o nome do responsável";
    else if (nomeResp !== inicial.responsavel.nome)
      responsavel.fullName = nomeResp;
    if (cpfResp) responsavel.cpf = cpfResp;
  }
  if (cpfResp && !validateCPF(cpfResp))
    erros["responsavel.cpf"] = "CPF do responsável inválido";
  if (Object.keys(responsavel).length) correcao.legalGuardian = responsavel;

  return {
    correcao,
    erros,
    mudouCpf,
    nadaMudou: Object.keys(correcao).length === 0,
  };
}

/** O nome que a linha da tabela de estudantes mostra (mesma regra da api). */
export function nomeDaLinha(student: XLSXStudentCourseFull): string {
  return student.usar_nome_social && student.nome_social
    ? `${student.nome_social.split(" ")[0]} ${student.sobrenome}`
    : `${student.nome} ${student.sobrenome}`;
}

/** Só quem tem Gerenciar Estudantes vê o lápis (a api também exige). */
export function podeCorrigir(
  permissao: Partial<Record<Roles, boolean>>,
): boolean {
  return !!permissao[Roles.gerenciarEstudantes];
}

/** A linha da tabela de Estudantes depois da correção: nome, nascimento e CPF. */
export function linhaCorrigida(
  linha: StudentsDtoOutput,
  atualizado: XLSXStudentCourseFull,
): StudentsDtoOutput {
  return {
    ...linha,
    name: nomeDaLinha(atualizado),
    birthday: atualizado.data_nascimento,
    cpf: atualizado.cpf,
  };
}
