import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, schema } from "@/lib/database";

export const SESSION_COOKIE = "upnest_admin";
const TTL_SEC = 60 * 60 * 12;

export type AdminUser = { id: string; name: string; email: string; role: "admin" | "manager" };

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET must be at least 32 characters");
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function makeToken(userId: string, now = Date.now()) {
  const payload = `${userId}.${Math.floor(now / 1000) + TTL_SEC}`;
  return `${payload}.${sign(payload)}`;
}

export function readToken(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  const expected = Buffer.from(sign(`${userId}.${exp}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(exp) * 1000 < now) return null;
  return userId;
}

export async function setSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, makeToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: TTL_SEC,
  });
}

export async function clearSession() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
}

export async function currentAdmin(): Promise<AdminUser | null> {
  const id = readToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const u = await db().query.users.findFirst({ where: eq(schema.users.id, id) });
  if (!u || !u.active) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role === "admin" ? "admin" : "manager" };
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(role?: "admin"): Promise<AdminUser> {
  const u = await currentAdmin();
  if (!u) redirect("/admin/login");
  if (role === "admin" && u.role !== "admin") redirect("/admin?forbidden=1");
  return u;
}

export async function audit(userId: string | null, action: string, entityType?: string, entityId?: string, details?: unknown) {
  await db().insert(schema.auditLog).values({
    userId,
    action,
    entityType: entityType ?? null,
    entityId: entityId ?? null,
    details: details === undefined ? null : JSON.stringify(details).slice(0, 4000),
  });
}
