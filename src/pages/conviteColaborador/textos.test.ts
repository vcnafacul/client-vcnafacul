import { describe, expect, it } from "vitest";
import { aQuemPedirOutro, fraseDeEntrada, mensagemDaSituacao } from "./textos";

const base = { nomeCursinho: "Cursinho Popular", funcao: "Professor" };

describe("textos do convite", () => {
  // sem `type`: api antiga, só havia convite de colaborador
  it.each([undefined, "collaborator" as const])("colaborador (type %s)", (type) => {
    expect(fraseDeEntrada({ ...base, type })).toBe(
      "Você agora faz parte do Cursinho Popular como Professor.",
    );
    expect(aQuemPedirOutro({ type })).toBe("ao cursinho");
    expect(mensagemDaSituacao({ type, situacao: "expirado" })).toMatch(/coordenação do cursinho/);
    expect(mensagemDaSituacao({ type, situacao: "cancelado" })).toMatch(/coordenação do cursinho/);
  });

  it("representante", () => {
    const type = "representative" as const;
    expect(fraseDeEntrada({ ...base, type })).toBe("Você agora representa o Cursinho Popular.");
    expect(aQuemPedirOutro({ type })).toBe("à equipe do Você na Facul");
    expect(mensagemDaSituacao({ type, situacao: "expirado" })).toMatch(/equipe do Você na Facul/);
    expect(mensagemDaSituacao({ type, situacao: "cancelado" })).toMatch(/equipe do Você na Facul/);
  });
});
