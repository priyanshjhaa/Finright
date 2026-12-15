import { checkIntegrity, KnowledgeBase, type Reason, type Source } from "./schema";
import { reasons } from "./reasons";
import { sources } from "./sources";

/** Parsed once at import: a malformed KB fails loudly at build/test time, never at runtime in front of a user. */
export const kb: KnowledgeBase = KnowledgeBase.parse({
  version: "1.0.0",
  lastReviewed: "2026-12-15",
  sources,
  reasons,
});

const problems = checkIntegrity(kb);
if (problems.length) throw new Error(`Knowledge base integrity errors:\n- ${problems.join("\n- ")}`);

export const reasonById = new Map<string, Reason>(kb.reasons.map((r) => [r.id, r]));
export const sourceById = new Map<string, Source>(kb.sources.map((s) => [s.id, s]));
export const REASON_IDS = kb.reasons.map((r) => r.id) as [string, ...string[]];

export function kbStats() {
  const steps = kb.reasons.flatMap((r) => r.fixSteps);
  const count = (v: string) => steps.filter((s) => s.verification === v).length;
  return {
    reasons: kb.reasons.length,
    sources: kb.sources.length,
    steps: steps.length,
    official: count("official"),
    secondary: count("secondary"),
    needsExpert: count("needs_expert_verification"),
  };
}

export type { Reason, Source } from "./schema";
