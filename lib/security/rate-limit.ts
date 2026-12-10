import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db, hasDatabase } from "@/lib/database";

const memory = new Map<string, { start: number; count: number }>();

/**
 * Fixed-window rate limit. Uses PostgreSQL when available (works across server instances),
 * otherwise process memory.
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const now = Date.now();
  const start = Math.floor(now / (windowSec * 1000)) * windowSec * 1000;
  if (hasDatabase()) {
    const res = await db().execute<{ count: number }>(sql`
      insert into rate_limits (key, window_start, count) values (${key}, ${new Date(start).toISOString()}, 1)
      on conflict (key, window_start) do update set count = rate_limits.count + 1
      returning count`);
    if (Math.random() < 0.02) {
      await db().execute(sql`delete from rate_limits where window_start < now() - interval '1 day'`);
    }
    return Number(res.rows[0]?.count ?? 0) <= limit;
  }
  const cur = memory.get(key);
  if (!cur || cur.start !== start) memory.set(key, { start, count: 1 });
  else cur.count++;
  return (memory.get(key)!.count) <= limit;
}

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

/** IPs are stored only as salted hashes (RODO). */
export function hashIp(ip: string): string {
  return createHash("sha256").update(`${process.env.IP_HASH_SALT || "upnest"}:${ip}`).digest("hex");
}
