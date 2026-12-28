import { describe, expect, it } from "vitest";
import { conversaCombina } from "./buscaDeConversas";

describe("conversaCombina", () => {
  const nova = { userName: "Mari", userEmail: "Maria.Souza@x.com" };

  it.each(["", "  ", "MARI", " souza@ ", "x.com"])("acha com %j", (busca) => {
    expect(conversaCombina(nova, busca)).toBe(true);
  });

  it("não acha o que não está no nome nem no e-mail", () => {
    expect(conversaCombina(nova, "joão")).toBe(false);
  });

  it("⚠️ conversa antiga, sem e-mail: acha pelo nome e não quebra", () => {
    expect(conversaCombina({ userName: "Mari" }, "mari")).toBe(true);
    expect(conversaCombina({ userName: "Mari" }, "x.com")).toBe(false);
  });
});
