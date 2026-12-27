import { describe, expect, it } from "vitest";
import { dadosIniciais } from "./dadosIniciais";

describe("dadosIniciais (tickets/073 04)", () => {
  const conta = { id: "u1", email: "ana@x.com" };

  it("com dados anteriores, preenche o formulário", () => {
    const d = dadosIniciais({
      ...conta,
      firstName: "Ana",
      whatsapp: "16999990000",
      phone: "1633330000",
      birthday: "2000-05-10T03:00:00.000Z",
      number: 12,
      city: "Franca",
    });
    expect(d).toMatchObject({
      userId: "u1",
      email: "ana@x.com",
      firstName: "Ana",
      whatsapp: "16999990000",
      number: 12,
      city: "Franca",
    });
    expect(d.birthday).toEqual(new Date("2000-05-10T03:00:00.000Z"));
  });

  it("api de hoje: o WhatsApp sai do telefone da conta", () => {
    expect(dadosIniciais({ ...conta, phone: "16999990000" }).whatsapp).toBe(
      "16999990000",
    );
  });

  it("⚠️ sem data de nascimento fica vazia, não 01/01/1970", () => {
    for (const birthday of [null, undefined, "", "x"]) {
      expect(dadosIniciais({ ...conta, birthday }).birthday).toBeUndefined();
    }
  });

  it("campos nulos viram texto vazio", () => {
    expect(
      dadosIniciais({ ...conta, firstName: null, socialName: null, city: null, state: null }),
    ).toMatchObject({
      firstName: "",
      lastName: "",
      socialName: "",
      whatsapp: "",
      city: "",
      state: "",
    });
  });
});
