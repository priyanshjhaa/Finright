import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { llmConfig } from "@/lib/classifier/llm";
import { db } from "@/lib/db/client";
import { kb } from "@/lib/kb";

async function dbStatus(): Promise<"ok" | "unavailable"> {
  try {
    await Promise.race([
      db().execute(sql`select 1`),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000)),
    ]);
    return "ok";
  } catch {
    return "unavailable";
  }
}

export async function GET() {
  await connection(); // evaluate env per request, not at build
  const llm = llmConfig();
  const database = await dbStatus();
  return Response.json({
    ok: database === "ok",
    database,
    mode: llm ? "rules+ai" : "rules-only",
    aiProvider: llm?.provider ?? null,
    kbVersion: kb.version,
    reasons: kb.reasons.length,
  });
}
