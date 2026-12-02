import { describe, expect, it } from "vitest";
import { caminhoDeVolta, comVoltar } from "./caminhoDeVolta";

describe("caminhoDeVolta", () => {
  it("devolve o caminho interno do ?voltar=", () => {
    expect(caminhoDeVolta("?voltar=%2Fcursinho%2Finscricao%2Fabc")).toBe(
      "/cursinho/inscricao/abc",
    );
    expect(caminhoDeVolta("?erro=google&voltar=%2Fx%3Fa%3D1")).toBe("/x?a=1");
  });

  it("sem voltar: null", () => {
    expect(caminhoDeVolta("")).toBeNull();
    expect(caminhoDeVolta("?erro=google")).toBeNull();
  });

  it.each(["//site-malicioso.com", "https://site-malicioso.com", "/\\site-malicioso.com", "x"])(
    "⚠️ %s não é caminho interno: null",
    (voltar) => {
      expect(caminhoDeVolta(`?voltar=${encodeURIComponent(voltar)}`)).toBeNull();
    },
  );
});

describe("comVoltar", () => {
  it("acrescenta o voltar ao caminho", () => {
    expect(comVoltar("/login", "/cursinho/inscricao/abc")).toBe(
      "/login?voltar=%2Fcursinho%2Finscricao%2Fabc",
    );
  });

  it("sem voltar, o caminho fica igual", () => {
    expect(comVoltar("/login", null)).toBe("/login");
    expect(comVoltar("/login", undefined)).toBe("/login");
  });
});
