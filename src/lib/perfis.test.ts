import { describe, expect, it } from "vitest";
import { ALUNO_SEM_PERFIL, nomeDosPerfis, perfilPrincipal } from "./perfis";

describe("perfis (tickets/066)", () => {
  it("sem perfil → 'Aluno (sem perfil)' (ou o texto pedido)", () => {
    expect(nomeDosPerfis([])).toBe(ALUNO_SEM_PERFIL);
    expect(nomeDosPerfis(null)).toBe(ALUNO_SEM_PERFIL);
    expect(nomeDosPerfis(undefined, "—")).toBe("—");
  });

  it("vários perfis, na ordem da api", () => {
    expect(
      nomeDosPerfis([
        { id: "a", name: "Professor" },
        { id: "b", name: "Revisor" },
      ]),
    ).toBe("Professor, Revisor");
  });

  it("o perfil `aluno` aparece pelo nome (convive com sem perfil até o 05b)", () => {
    expect(nomeDosPerfis([{ id: "x", name: "aluno" }])).toBe("aluno");
  });

  it("principal = o primeiro; sem perfil = null", () => {
    expect(perfilPrincipal([{ id: "a", name: "A" }, { id: "b", name: "B" }])).toEqual({ id: "a", name: "A" });
    expect(perfilPrincipal([])).toBeNull();
  });
});
