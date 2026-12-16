import { createHash } from "node:crypto";
import type { FixStep } from "@/lib/kb/schema";
import type { Decision, SignoffEntry, StepSignoff } from "./types";

/**
 * Fingerprint of everything an expert vouches for in a step. Any edit to the text, actor,
 * verification level, sources or note gives a new hash, which voids earlier sign-offs.
 */
export function stepHash(reasonId: string, s: FixStep): string {
  const payload = JSON.stringify([reasonId, s.text, s.actor, s.verification, [...s.sourceIds].sort(), s.note ?? ""]);
  return createHash("sha256").update(payload).digest("hex").slice(0, 24);
}

export interface SignoffRow {
  reasonId: string;
  stepIndex: number;
  stepHash: string;
  stepText: string;
  decision: Decision;
  note: string;
  actorId: string;
  expertName: string | null;
  updatedAt: Date;
}

const entry = (r: SignoffRow): SignoffEntry => ({
  actorId: r.actorId,
  expertName: r.expertName ?? "Former expert",
  note: r.note,
  at: r.updatedAt.toISOString(),
});
const newestFirst = (a: SignoffRow, b: SignoffRow) => b.updatedAt.getTime() - a.updatedAt.getTime();

/**
 * Sign-off state of each fix step of one reason.
 * - flagged:    at least one expert raised a concern about the current wording (wins over approvals).
 * - signed_off: at least one approval of the current wording and no open flag.
 * - outdated:   nobody has reviewed the current wording, but an earlier version of this step was reviewed.
 * - none:       never reviewed.
 * Rows are matched by hash first, so a step that only moved position keeps its sign-off.
 */
export function stepStatuses(reasonId: string, steps: FixStep[], rows: SignoffRow[]): StepSignoff[] {
  const mine = rows.filter((r) => r.reasonId === reasonId).sort(newestFirst);
  const hashes = steps.map((s) => stepHash(reasonId, s));
  const live = new Set(hashes);

  return steps.map((_, i) => {
    const hash = hashes[i];
    const current = mine.filter((r) => r.stepHash === hash);
    const approvals = current.filter((r) => r.decision === "approved").map(entry);
    const flags = current.filter((r) => r.decision === "flagged").map(entry);
    const old = mine.find((r) => r.stepIndex === i && !live.has(r.stepHash));
    const state: StepSignoff["state"] = flags.length
      ? "flagged"
      : approvals.length
        ? "signed_off"
        : old
          ? "outdated"
          : "none";
    return {
      stepIndex: i,
      stepHash: hash,
      state,
      approvals,
      flags,
      ...(state === "outdated" && old ? { previous: { ...entry(old), decision: old.decision, stepText: old.stepText } } : {}),
    };
  });
}

export function summarise(all: StepSignoff[]) {
  const t = { steps: all.length, signed_off: 0, flagged: 0, outdated: 0, none: 0 };
  for (const s of all) t[s.state]++;
  return t;
}
