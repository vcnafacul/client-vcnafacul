import { describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@/utils/fetchWrapper", () => ({ default: h.fetch }));
vi.mock("@/services/urls", () => ({
  attendanceRecord: "http://api/attendance-record",
}));

import { getAttendanceRecord } from "./getAttendanceRecord";

describe("getAttendanceRecord", () => {
  it("⚠️ quem registrou é o nome do colaborador, sem depender da conta (074/07)", async () => {
    h.fetch.mockResolvedValue({
      status: 200,
      json: async () => ({
        data: [{ id: "r1", registeredBy: { name: "Nina Reis" } }],
        page: 1,
        limit: 10,
        totalItems: 1,
      }),
    });
    const { data } = await getAttendanceRecord("tk", 1, 10, "t1");
    expect(data[0].registeredBy).toBe("Nina Reis");
  });
});
