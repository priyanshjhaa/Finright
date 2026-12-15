import { connection } from "next/server";
import { llmConfig } from "@/lib/classifier/llm";
import { kb } from "@/lib/kb";

export async function GET() {
  await connection(); // evaluate env per request, not at build
  const llm = llmConfig();
  return Response.json({
    ok: true,
    mode: llm ? "rules+ai" : "rules-only",
    aiProvider: llm?.provider ?? null,
    kbVersion: kb.version,
    reasons: kb.reasons.length,
  });
}
