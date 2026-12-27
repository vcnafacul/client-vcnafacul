import { describe, expect, it } from "vitest";
import { useAuthStore } from "@/store/auth";
import { decoderUser } from "./decodedUser";
import { nomeCompletoDaSessao, nomeDaSessao } from "./nomeDaSessao";

const token = (user: object, resto: object = { roles: [1], profiles: ["student"] }) => {
  const bytes = new TextEncoder().encode(JSON.stringify({ user, ...resto }));
  return `a.${btoa(String.fromCharCode(...bytes))}.c`;
};

const COMPLETO = {
  id: "u1",
  email: "ana@teste.com",
  firstName: "Ana",
  lastName: "Souza",
  birthday: "2000-03-05T00:00:00.000Z",
  state: "S%C3%A3o%20Paulo",
};

describe("decoderUser", () => {
  it("token atual: data em dd/mm/aaaa e estado decodificado", () => {
    const { user, permissao, profiles } = decoderUser(token(COMPLETO));
    expect(user).toMatchObject({
      firstName: "Ana",
      birthday: "05/03/2000",
      state: "São Paulo",
    });
    expect(permissao).toEqual({ 1: true });
    expect(profiles).toEqual(["student"]);
  });

  it.each([
    ["10", "31/10/1999"],
    ["12", "31/12/1999"],
  ])("mês %s sai certo", (mes, esperado) => {
    const t = token({ ...COMPLETO, birthday: `1999-${mes}-31T00:00:00.000Z` });
    expect(decoderUser(t).user.birthday).toBe(esperado);
  });

  it.each([
    ["ausentes", {}],
    ["nulos", { birthday: null, state: null, firstName: null, lastName: null }],
    ["vazios", { birthday: "", state: "" }],
  ])("⚠️ conta sem dados pessoais (%s) entra", (_, extra) => {
    const { user } = decoderUser(
      token({ id: "u1", email: "ana@teste.com", nickname: "Aninha", ...extra }),
    );
    expect(user.birthday).toBeUndefined();
    expect(user.state).toBeUndefined();
    expect(nomeDaSessao(user)).toBe("Aninha");
    expect(nomeCompletoDaSessao(user)).toBe("Aninha");
  });
});

describe("nome de quem está logado", () => {
  it("sem apelido: nome social de quem usa; vazio cai no primeiro nome", () => {
    const base = { firstName: "Ana", lastName: "Souza" };
    expect(nomeDaSessao(base)).toBe("Ana");
    expect(nomeDaSessao({ ...base, socialName: "Bia", useSocialName: true })).toBe("Bia");
    expect(nomeDaSessao({ ...base, socialName: "", useSocialName: true })).toBe("Ana");
    expect(nomeDaSessao({ ...base, nickname: "Aninha" })).toBe("Aninha");
    expect(nomeDaSessao({})).toBe("");
  });

  it("nome completo ignora o apelido quando há nome", () => {
    expect(
      nomeCompletoDaSessao({ firstName: "Ana", lastName: "Souza", nickname: "Aninha" }),
    ).toBe("Ana Souza");
  });

  it("atualizar a conta não perde o apelido que veio no token", () => {
    const { doAuth, updateAccount } = useAuthStore.getState();
    doAuth(decoderUser(token({ email: "ana@teste.com", nickname: "Aninha" })));
    updateAccount({ email: "ana@teste.com", firstName: "Ana" });
    expect(useAuthStore.getState().data.user).toMatchObject({
      nickname: "Aninha",
      firstName: "Ana",
    });
    useAuthStore.getState().logout();
  });
});
