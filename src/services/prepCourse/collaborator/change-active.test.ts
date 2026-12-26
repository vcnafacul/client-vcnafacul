import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchWrapper = vi.hoisted(() => vi.fn());
vi.mock("@/utils/fetchWrapper", () => ({ default: fetchWrapper }));

import { changeActive, ErroAtivaEmOutroCursinho } from "./change-active";

const recusa = (corpo: unknown) =>
  fetchWrapper.mockResolvedValue({ status: 409, json: async () => corpo });

describe("changeActive", () => {
  beforeEach(() => fetchWrapper.mockReset());

  it("⚠️ 077/03: ativa em outro cursinho → erro próprio, com o nome", async () => {
    recusa({
      code: "ACTIVE_IN_ANOTHER_PREP_COURSE",
      prepCourseName: "Cursinho B",
      message: "Esta pessoa já é colaboradora ativa em outro cursinho: Cursinho B.",
    });
    const erro = await changeActive("tk", "c1", true).catch((e) => e);
    expect(erro).toBeInstanceOf(ErroAtivaEmOutroCursinho);
    expect(erro.cursinho).toBe("Cursinho B");
  });

  it.each([
    ["sem o nome", { code: "ACTIVE_IN_ANOTHER_PREP_COURSE", prepCourseName: null }],
    ["outro 409", { prepCourseName: "Cursinho B" }],
  ])("%s → erro comum, com a mensagem da api", async (_, corpo) => {
    recusa({ ...corpo, message: "mensagem da api" });
    const erro = await changeActive("tk", "c1", true).catch((e) => e);
    expect(erro).not.toBeInstanceOf(ErroAtivaEmOutroCursinho);
    expect(erro.message).toBe("mensagem da api");
  });
});
