import { describe, expect, it } from "vitest";
import { leadSchema } from "@/lib/validation/lead";

const recruit = { type: "recruit", name: "Jan", phone: "+48 500 000 000", language: "pl", city: "Warszawa", vehicleStatus: "rent", platform: "any", consent: true, locale: "pl" };

describe("lead validation", () => {
  it("accepts a recruitment lead", () => {
    expect(leadSchema.safeParse(recruit).success).toBe(true);
  });
  it("rejects a short phone", () => {
    const r = leadSchema.safeParse({ ...recruit, phone: "12345" });
    expect(r.success).toBe(false);
  });
  it("requires consent", () => {
    expect(leadSchema.safeParse({ ...recruit, consent: false }).success).toBe(false);
  });
  it("requires company for B2B", () => {
    const r = leadSchema.safeParse({ type: "partner", name: "Anna", phone: "+48 600 000 000", email: "a@b.pl", city: "Warszawa", fleetSize: "10", cooperation: "fleet", consent: true, locale: "pl" });
    expect(r.success).toBe(false);
  });
  it("rejects an unknown type", () => {
    expect(leadSchema.safeParse({ ...recruit, type: "x" }).success).toBe(false);
  });
});
