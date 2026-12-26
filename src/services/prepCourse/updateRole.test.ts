import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchWrapper = vi.hoisted(() => vi.fn());
vi.mock("../../utils/fetchWrapper", () => ({ default: fetchWrapper }));

import { EditRoleDto } from "@/dtos/roles/editRole";
import { updateRole } from "./updateRole";

const responder = (status: number, corpo?: object) =>
  fetchWrapper.mockResolvedValue(
    new Response(corpo ? JSON.stringify(corpo) : "", { status }),
  );
const editar = () => updateRole("tok", { id: "r1" } as EditRoleDto);

describe("updateRole (função do cursinho)", () => {
  beforeEach(() => fetchWrapper.mockReset());

  it("sucesso não lança", async () => {
    responder(200, {});
    await expect(editar()).resolves.toBeUndefined();
  });

  it.each([400, 403, 404])(
    "⚠️ recusa %s vira erro com o motivo (o 403 passava como sucesso)",
    async (status) => {
      responder(status, { message: "Esta função é do representante" });
      await expect(editar()).rejects.toThrow("Esta função é do representante");
    },
  );

  it("500: texto genérico", async () => {
    responder(500, { message: "Internal server error" });
    await expect(editar()).rejects.toThrow("Erro ao editar função");
  });
});
