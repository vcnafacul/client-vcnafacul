import { describe, expect, it } from "vitest";
import {
  avisoDoLogin,
  caminhoDeVolta,
  comVoltar,
  ehTelaComLogin,
  loginComVolta,
} from "./caminhoDeVolta";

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

describe("loginComVolta e avisoDoLogin (070-06)", () => {
  it("monta o login com o endereço de volta e o motivo, e o voltar continua legível", () => {
    const url = loginComVolta("/login", "/dashboard/turmas?p=2", "entrar");
    expect(url).toBe("/login?voltar=%2Fdashboard%2Fturmas%3Fp%3D2&aviso=entrar");
    const search = url.slice(url.indexOf("?"));
    expect(caminhoDeVolta(search)).toBe("/dashboard/turmas?p=2");
    expect(avisoDoLogin(search)).toBe("entrar");
  });

  it("aviso desconhecido ou ausente: null", () => {
    expect(avisoDoLogin("?aviso=sessao")).toBe("sessao");
    expect(avisoDoLogin("?aviso=qualquer")).toBeNull();
    expect(avisoDoLogin("?aviso=toString")).toBeNull();
    expect(avisoDoLogin("")).toBeNull();
  });
});

describe("ehTelaComLogin (070-06)", () => {
  it.each(["/dashboard", "/dashboard/turmas", "/simulado/responder", "/suporte"])(
    "%s é tela com login",
    (p) => expect(ehTelaComLogin(p)).toBe(true),
  );
  it.each(["/", "/login", "/cursinho/inscricao/abc", "/dashboardx", "/suporte-x"])(
    "%s não é",
    (p) => expect(ehTelaComLogin(p)).toBe(false),
  );
});
