import { and, eq, sql } from "drizzle-orm";
import { assertExpert, CaseError } from "@/lib/cases/repo";
import { cleanText } from "@/lib/classifier/normalize";
import { db, schema } from "@/lib/db/client";
import { kb, reasonById } from "@/lib/kb";
import { maskPii } from "@/lib/pii/mask";
import { stepHash, stepStatuses, summarise, type SignoffRow } from "./status";
import type { Decision, SignoffOverview } from "./types";

const { stepSignoffs: so, experts } = schema;

async function rows(): Promise<SignoffRow[]> {
  const r = await db()
    .select({
      reasonId: so.reasonId, stepIndex: so.stepIndex, stepHash: so.stepHash, stepText: so.stepText,
      decision: so.decision, note: so.note, actorId: so.actorId, expertName: experts.name, updatedAt: so.updatedAt,
    })
    .from(so)
    .leftJoin(experts, eq(so.actorId, experts.id));
  return r.map((x) => ({ ...x, decision: x.decision as Decision }));
}

export async function signoffOverview(): Promise<SignoffOverview> {
  const all = await rows();
  const byReason = Object.fromEntries(kb.reasons.map((r) => [r.id, stepStatuses(r.id, r.fixSteps, all)]));
  return { byReason, totals: summarise(Object.values(byReason).flat()) };
}

/**
 * Resolves the step the expert looked at. The client sends the hash it was shown: if the KB was
 * redeployed with different wording since, we refuse rather than sign off text they never read.
 */
function currentStep(reasonId: string, stepIndex: number, hash: string) {
  const step = reasonById.get(reasonId)?.fixSteps[stepIndex];
  if (!step) throw new CaseError("NOT_FOUND", "That fix step no longer exists. Reload the page.");
  if (stepHash(reasonId, step) !== hash) {
    throw new CaseError("CONFLICT", "This step was changed since you opened the page. Reload and review the new wording.");
  }
  return step;
}

export interface SignoffInput {
  reasonId: string;
  stepIndex: number;
  stepHash: string;
  decision: Decision;
  note?: string;
  actorId: string;
}

export async function saveSignoff(input: SignoffInput) {
  await assertExpert(input.actorId);
  const step = currentStep(input.reasonId, input.stepIndex, input.stepHash);
  const note = cleanText(maskPii(input.note ?? "").text);
  if (input.decision === "flagged" && note.length < 5) {
    throw new CaseError("VALIDATION", "Say what's wrong with the step so it can be fixed.");
  }
  const values = {
    reasonId: input.reasonId,
    stepIndex: input.stepIndex,
    stepHash: input.stepHash,
    stepText: step.text,
    decision: input.decision,
    note,
    actorId: input.actorId,
  };
  await db()
    .insert(so)
    .values(values)
    .onConflictDoUpdate({ target: [so.stepHash, so.actorId], set: { ...values, updatedAt: sql`now()` } });
  return signoffOverview();
}

export async function withdrawSignoff(input: { reasonId: string; stepIndex: number; stepHash: string; actorId: string }) {
  await assertExpert(input.actorId);
  currentStep(input.reasonId, input.stepIndex, input.stepHash);
  await db().delete(so).where(and(eq(so.stepHash, input.stepHash), eq(so.actorId, input.actorId)));
  return signoffOverview();
}
