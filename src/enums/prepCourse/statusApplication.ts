export enum StatusApplication {
UnderReview = "Em Análise",
  Rejected = "Indeferido",
  Enrolled = "Matriculado",
  DeclaredInterest = "Declarou Interesse",
  CalledForEnrollment = "Convocado para matrícula",
  MissedDeadline = "Não declarou interesse",
  EnrollmentNotConfirmed = "Matrícula não confirmada",
  EnrollmentCancelled = "Matrícula Cancelada",
  SendedDocument = "Enviado Documento",
  EnrollmentClosed = "Matrícula Encerrada",
  Test = "Teste",
  // tickets/068 04: só aparece no log (correção cadastral feita pelo cursinho)
  AlteracaoCadastral = "Alteração Cadastral",
}
