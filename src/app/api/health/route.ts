import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { llmConfig } from "@/lib/classifier/llm";
import { db } from "@/lib/db/client";
import { kb } from "@/lib/kb";

const ping = () =>
  Promise.race([
    db().execute(sql`select 1`),
    new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000)),
  ]);

/**
 * Checks the database and times one round trip on a warm connection. A few ms means the server
 * and database share a region; 100+ ms means they are far apart and every query pays for it.
 */
async function dbStatus(): Promise<{ database: "ok" | "unavailable"; dbRoundTripMs: number | null }> {
  try {
    await ping();
    const t = performance.now();
    await ping();
    return { database: "ok", dbRoundTripMs: Math.round(performance.now() - t) };
  } catch {
    return { database: "unavailable", dbRoundTripMs: null };
  }
}

export async function GET() {
  await connection(); // evaluate env per request, not at build
  const llm = llmConfig();
  const { database, dbRoundTripMs } = await dbStatus();
  return Response.json({
    ok: database === "ok",
    database,
    dbRoundTripMs,
    region: process.env.VERCEL_REGION ?? "local",
    mode: llm ? "rules+ai" : "rules-only",
    aiProvider: llm?.provider ?? null,
    kbVersion: kb.version,
    reasons: kb.reasons.length,
  });
}
