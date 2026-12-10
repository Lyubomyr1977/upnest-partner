import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  // eslint-disable-next-line no-var
  var __upnestPool: Pool | undefined;
}

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

let _db: NodePgDatabase<typeof schema> | undefined;

/** Single pool per process (survives dev hot reloads). */
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!_db) {
    const pool = (globalThis.__upnestPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 10 }));
    _db = drizzle(pool, { schema });
  }
  return _db;
}

export { schema };
