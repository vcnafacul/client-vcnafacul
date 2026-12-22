import { describe, expect, it } from "vitest";
import {
  funcaoDepoisDaAtivacao,
  funcaoDoColaborador,
  perfisDepoisDaAtivacao,
} from "./funcao";

const prof = { id: "r1", name: "Professor" };

describe("função do colaborador (tickets/066 06 e 09a)", () => {
  it("lê `roles`: o primeiro é o principal", () => {
    expect(
      funcaoDoColaborador({ roles: [prof, { id: "r2", name: "Revisor" }] }),
    ).toEqual(prof);
  });

  it("sem perfil (lista vazia) não tem função", () => {
    expect(funcaoDoColaborador({ roles: [] })).toBeNull();
    expect(funcaoDoColaborador({})).toBeNull();
  });

  it("inativar (roles []) tira a função da linha; reativar devolve", () => {
    expect(funcaoDepoisDaAtivacao({ roles: [] }, prof)).toBeNull();
    expect(funcaoDepoisDaAtivacao({ roles: [prof] }, null)).toEqual(prof);
    expect(perfisDepoisDaAtivacao({ roles: [] }, [prof])).toEqual([]);
  });

  it("resposta sem a lista mantém o atual", () => {
    expect(funcaoDepoisDaAtivacao({}, prof)).toEqual(prof);
    expect(perfisDepoisDaAtivacao({}, [prof])).toEqual([prof]);
  });
});
