import { describe, expect, it } from "vitest";
import {
  erroDoTelefoneDeEmergencia,
  telefoneDeEmergenciaParaEnvio,
} from "./telefoneDeEmergencia";

/* tickets/065-03: o telefone de emergência é opcional; preenchido, tem de ser um número completo. */
describe("erroDoTelefoneDeEmergencia", () => {
  const whatsapp = "(16) 99999-0000";

  it.each([undefined, "", "   "])("vazio (%j) passa", (valor) => {
    expect(erroDoTelefoneDeEmergencia(valor, whatsapp)).toBeNull();
  });

  it.each(["(16) 98888-0000", "(16) 3333-0000"])("número completo %s passa", (valor) => {
    expect(erroDoTelefoneDeEmergencia(valor, whatsapp)).toBeNull();
  });

  it.each(["(16", "(16) 9", "(16) 9888-000"])("⚠️ pela metade (%s) não passa", (valor) => {
    expect(erroDoTelefoneDeEmergencia(valor, whatsapp)).toBe(
      "Número incompleto. Informe o DDD e o número.",
    );
  });

  it("igual ao WhatsApp não passa", () => {
    expect(erroDoTelefoneDeEmergencia("(16) 99999-0000", whatsapp)).toBe(
      "O telefone de emergência não pode ser igual ao WhatsApp",
    );
    // mesma sequência de dígitos, máscara diferente
    expect(erroDoTelefoneDeEmergencia("16999990000", whatsapp)).toBe(
      "O telefone de emergência não pode ser igual ao WhatsApp",
    );
  });
});

describe("telefoneDeEmergenciaParaEnvio", () => {
  it("vazio vira undefined, para a api gravar nulo e não texto vazio", () => {
    expect(telefoneDeEmergenciaParaEnvio("")).toBeUndefined();
    expect(telefoneDeEmergenciaParaEnvio(undefined)).toBeUndefined();
    expect(telefoneDeEmergenciaParaEnvio("  ")).toBeUndefined();
  });

  it("preenchido segue como está", () => {
    expect(telefoneDeEmergenciaParaEnvio("(16) 98888-0000")).toBe("(16) 98888-0000");
  });
});
