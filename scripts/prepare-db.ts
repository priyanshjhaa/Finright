/**
 * Runs before `next build` on Vercel: applies migrations, then seeds the FAKE demo data
 * (the seed is a no-op once cases exist). Skips cleanly if no database is connected yet,
 * so the very first deploy still succeeds.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { execSync } from "node:child_process";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.warn("[prepare-db] No DATABASE_URL: skipping migrations and seed. Connect a database and redeploy.");
    return;
  }
  if (process.env.VERCEL && !process.env.UAN_HASH_SECRET) {
    throw new Error("UAN_HASH_SECRET is not set. Add it in Vercel → Settings → Environment Variables, then redeploy.");
  }
  const client = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
    console.log("[prepare-db] Migrations applied.");
  } finally {
    await client.end();
  }
  execSync("npx tsx scripts/seed.ts", { stdio: "inherit" });
}

main().catch((e) => {
  console.error("[prepare-db] Failed:", (e as Error).message);
  process.exit(1);
});
