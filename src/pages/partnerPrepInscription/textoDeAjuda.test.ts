import { describe, expect, it } from "vitest";
import { textoDeAjuda } from "./textoDeAjuda";

/* tickets/065-04a: o texto de ajuda da pergunta aparece na tela, e não mais só como placeholder. */
describe("textoDeAjuda", () => {
  it("devolve o texto, sem espaços nas pontas", () => {
    expect(textoDeAjuda("  Some os salários de todos.  ")).toBe("Some os salários de todos.");
  });

  it("preserva as quebras de linha do meio", () => {
    expect(textoDeAjuda("Linha 1\nLinha 2")).toBe("Linha 1\nLinha 2");
  });

  it.each([undefined, null, "", "   "])("sem texto (%j): null", (valor) => {
    expect(textoDeAjuda(valor)).toBeNull();
  });

  it('⚠️ "undefined" gravado por cópia antiga de pergunta não é texto de ajuda', () => {
    expect(textoDeAjuda("undefined")).toBeNull();
    expect(textoDeAjuda("null")).toBeNull();
  });
});
