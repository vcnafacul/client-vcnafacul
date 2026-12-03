import { ComplexCondition } from "./condition";

export enum AnswerType {
  Text = "Text",
  Number = "Number",
  Boolean = "Boolean",
  Options = "Options",
}

export enum AnswerCollectionType {
  Single = "single",
  Multiple = "multiple",
}

/**
 * Como a resposta de uma pergunta de número é digitada e mostrada
 * (tickets/065-04b). O valor enviado é sempre número; sem formato = inteiro.
 */
export enum NumberFormat {
  Integer = "integer",
  Decimal = "decimal",
  Currency = "currency",
}

export interface QuestionForm {
  _id: string;
  text: string;
  helpText?: string;
  answerType: AnswerType;
  format?: NumberFormat;
  collection: AnswerCollectionType;
  options?: string[];
  conditions?: ComplexCondition;
  active: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}
