import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/sync", () => ({ syncEntity: vi.fn() }));
import { formatLeadNumber } from "@/lib/leads/service";

describe("lead number", () => {
  it("pads to five digits with the year", () => {
    expect(formatLeadNumber(1, 2026)).toBe("UP-2026-00001");
    expect(formatLeadNumber(123456, 2027)).toBe("UP-2027-123456");
  });
});
