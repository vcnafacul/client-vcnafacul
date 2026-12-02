/*
  Telefone de emergência da inscrição (tickets/065-03): opcional. A api já
  aceitava o campo ausente; a tela é que o mostrava como obrigatório.
*/
const digitos = (valor?: string) => (valor ?? "").replace(/\D/g, "");

/** A mensagem de erro, ou `null` quando o valor serve (vazio serve). */
export function erroDoTelefoneDeEmergencia(
  valor: string | undefined,
  whatsapp: string,
): string | null {
  const numero = digitos(valor);
  if (!numero) return null;
  // DDD + fixo (10) ou celular (11): pela metade não serve para avisar ninguém
  if (numero.length < 10) {
    return "Número incompleto. Informe o DDD e o número.";
  }
  if (numero === digitos(whatsapp)) {
    return "O telefone de emergência não pode ser igual ao WhatsApp";
  }
  return null;
}

/** Vazio vai como `undefined`: a coluna fica nula, e não com texto vazio. */
export function telefoneDeEmergenciaParaEnvio(valor?: string): string | undefined {
  return digitos(valor) ? valor : undefined;
}
