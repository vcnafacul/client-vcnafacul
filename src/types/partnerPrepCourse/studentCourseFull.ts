import { StatusApplication } from "@/enums/prepCourse/statusApplication";
import { SocioeconomicAnswer } from "@/pages/partnerPrepInscription/data";

export interface Documents {
  key: string;
  name: string;
  createdAt: Date;
  expiredAt: Date;
}

export interface LogStudent {
  id: string;
  studentId: string;
  applicationStatus: StatusApplication;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentCourseFull {
  id: string;
  userId: string;
  cadastrado_em: Date;
  email: string;
  cpf: string;
  rg: string;
  uf: string;
  status: StatusApplication;
  telefone_emergencia: string;
  whatsapp: string;
  nome: string;
  sobrenome: string;
  nome_social: string;
  usar_nome_social: boolean;
  data_nascimento: Date;
  telefone: string;
  bairro: string;
  rua: string;
  numero: number;
  complemento: string;
  CEP: string;
  cidade: string;
  estado: string;
  nome_guardiao_legal: string;
  telefone_guardiao_legal: string;
  rg_guardiao_legal: string;
  uf_guardiao_legal: string;
  cpf_guardiao_legal: string;
  parentesco_guardiao_legal: string;
  genero: string;
  isento: string;
  convocar: string;
  lista_de_espera: string;
  photo:string;
  areas_de_interesse?: string;
  cursos_selecionados?: string;
}

export interface StudentCourseFullDtoInput extends StudentCourseFull {
  socioeconomic: string;
  // último "Email de convocação enviado"; logs e documentos vêm à parte
  ultimo_email_convocacao: string | null;
  data_convocacao: string | null;
  data_limite_convocacao: string | null;
}

/**
 * Uma correção cadastral (tickets/068 04). O CPF vem mascarado ou não pela
 * api, conforme a permissão de quem pede — o client só mostra.
 */
export interface AlteracaoCadastral {
  data: string;
  por: string | null;
  justificativa: string;
  campos: Record<string, { antes: unknown; depois: unknown }>;
}

export interface XLSXStudentCourseFull extends StudentCourseFull {
  socioeconomic: SocioeconomicAnswer[];
  // A lista de inscritos não traz: carregados ao abrir os detalhes.
  logs?: LogStudent[];
  documents?: Documents[];
  data_convocacao: Date | null;
  data_limite_convocacao: Date | null;
  sended_email_recently: boolean;
  /** Só nos detalhes do estudante para o cursinho (`:id/details`). */
  alteracoes_cadastrais?: AlteracaoCadastral[];
}
