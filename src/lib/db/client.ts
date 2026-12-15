import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * One pool per server instance (and per dev HMR cycle). `prepare: false` keeps it compatible
 * with Supabase's transaction pooler (pgbouncer) on Vercel.
 */
const g = globalThis as unknown as { __r2rSql?: ReturnType<typeof postgres> };

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new DbUnavailableError("DATABASE_URL is not set");
  g.__r2rSql ??= postgres(url, { prepare: false, max: 5, idle_timeout: 20, connect_timeout: 8 });
  return g.__r2rSql;
}

export class DbUnavailableError extends Error {}

let _db: ReturnType<typeof drizzle<typeof schema>> | undefined;
export function db() {
  _db ??= drizzle(getSql(), { schema });
  return _db;
}

export { schema };
