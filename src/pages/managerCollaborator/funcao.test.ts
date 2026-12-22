import { describe, expect, it } from "vitest";
import { funcaoDepoisDaAtivacao, funcaoDoColaborador } from "./funcao";

const prof = { id: "r1", name: "Professor" };

describe("função do colaborador (tickets/066 06)", () => {
  it("lê `roles`: o primeiro é o principal", () => {
    expect(
      funcaoDoColaborador({ role: prof, roles: [prof, { id: "r2", name: "Revisor" }] }),
    ).toEqual(prof);
  });

  it("⚠️ sem perfil (api 05a): `{ id: null, name: 'Sem perfil' }` não vira função", () => {
    expect(
      funcaoDoColaborador({ role: { id: null, name: "Sem perfil" }, roles: [] }),
    ).toBeNull();
    expect(funcaoDoColaborador({ role: { id: null, name: "Sem perfil" } })).toBeNull();
    expect(funcaoDoColaborador({ role: null })).toBeNull();
  });

  it("api sem `roles`: o `role`", () => {
    expect(funcaoDoColaborador({ role: prof })).toEqual(prof);
  });

  it("inativar (roles []) tira a função da linha; reativar devolve", () => {
    expect(
      funcaoDepoisDaAtivacao({ role: { id: null, name: "Sem perfil" }, roles: [] }, prof),
    ).toBeNull();
    expect(funcaoDepoisDaAtivacao({ role: prof, roles: [prof] }, null)).toEqual(prof);
  });

  it("resposta sem nada de perfil mantém a função atual", () => {
    expect(funcaoDepoisDaAtivacao({}, prof)).toEqual(prof);
  });
});
