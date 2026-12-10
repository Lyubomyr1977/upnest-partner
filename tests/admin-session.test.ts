import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/database", () => ({ db: vi.fn(), schema: {} }));

let makeToken: (id: string, now?: number) => string;
let readToken: (t: string | undefined, now?: number) => string | null;
const id = "b62601ad-4001-4622-b565-6429d3a2223e";

beforeAll(async () => {
  process.env.ADMIN_SESSION_SECRET = "x".repeat(40);
  ({ makeToken, readToken } = await import("@/lib/admin/session"));
});

describe("admin session token", () => {
  it("round-trips", () => expect(readToken(makeToken(id))).toBe(id));
  it("rejects a tampered token", () => {
    const t = makeToken(id);
    expect(readToken(t.replace(id, "00000000-0000-0000-0000-000000000000"))).toBeNull();
  });
  it("expires after 12 hours", () => {
    const now = Date.now();
    expect(readToken(makeToken(id, now), now + 13 * 3600e3)).toBeNull();
  });
});
