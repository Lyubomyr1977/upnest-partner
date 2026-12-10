import { describe, expect, it } from "vitest";
import { href, internalPath, switchLocalePath } from "@/lib/i18n";

describe("localized URLs", () => {
  it("builds the English taxi slug from the spec", () => {
    expect(href("en", "taxi")).toBe("/en/taxi-jobs");
    expect(href("uk", "taxi")).toBe("/uk/praca-taxi");
  });
  it("switches language keeping the page", () => {
    expect(switchLocalePath("/pl/praca-taxi", "en")).toBe("/en/taxi-jobs");
    expect(switchLocalePath("/en/taxi-jobs", "ru")).toBe("/ru/praca-taxi");
  });
  it("maps an English public slug to the internal folder", () => {
    expect(internalPath("/en/taxi-jobs")).toBe("/en/praca-taxi");
  });
});
