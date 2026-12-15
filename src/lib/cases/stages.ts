/**
 * Case stage state machine. Pure and shared by server (enforcement) and client (UI hints).
 */
export const STAGES = ["REJECTED", "DOCS_PENDING", "READY_TO_REFILE", "REFILED", "SETTLED", "ESCALATED"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  REJECTED: "Rejected",
  DOCS_PENDING: "Docs pending",
  READY_TO_REFILE: "Ready to refile",
  REFILED: "Refiled",
  SETTLED: "Settled",
  ESCALATED: "Escalated",
};

/** Board column order. */
export const BOARD_ORDER: Stage[] = ["REJECTED", "DOCS_PENDING", "READY_TO_REFILE", "REFILED", "SETTLED", "ESCALATED"];

const TRANSITIONS: Record<Stage, readonly Stage[]> = {
  REJECTED: ["DOCS_PENDING", "READY_TO_REFILE", "ESCALATED"],
  DOCS_PENDING: ["READY_TO_REFILE", "ESCALATED"],
  READY_TO_REFILE: ["REFILED", "DOCS_PENDING", "ESCALATED"],
  REFILED: ["SETTLED", "REJECTED", "ESCALATED"],
  ESCALATED: ["DOCS_PENDING", "READY_TO_REFILE", "REFILED"],
  SETTLED: ["REJECTED"], // reopen only, with a reason
};

export function allowedNext(from: Stage): readonly Stage[] {
  return TRANSITIONS[from];
}

/** Moves that must carry a written reason. */
export function requiresNote(from: Stage, to: Stage): boolean {
  return (from === "SETTLED" && to === "REJECTED") || to === "ESCALATED";
}

export function isReopen(from: Stage, to: Stage) {
  return from === "SETTLED" && to === "REJECTED";
}

export type TransitionCheck =
  | { ok: true; reopen: boolean }
  | { ok: false; code: "SAME_STAGE" | "NOT_ALLOWED" | "NOTE_REQUIRED"; message: string };

export function checkTransition(from: Stage, to: Stage, note?: string | null): TransitionCheck {
  if (from === to) return { ok: false, code: "SAME_STAGE", message: `Case is already in “${STAGE_LABEL[to]}”.` };
  if (!TRANSITIONS[from].includes(to)) {
    const options = TRANSITIONS[from].map((s) => STAGE_LABEL[s]).join(", ");
    return {
      ok: false,
      code: "NOT_ALLOWED",
      message: `Can't move from “${STAGE_LABEL[from]}” to “${STAGE_LABEL[to]}”. Allowed next: ${options}.`,
    };
  }
  if (requiresNote(from, to) && !(note && note.trim().length >= 5)) {
    return {
      ok: false,
      code: "NOTE_REQUIRED",
      message: isReopen(from, to)
        ? "Reopening a settled case needs a reason (at least 5 characters)."
        : "Escalating needs a reason (at least 5 characters).",
    };
  }
  return { ok: true, reopen: isReopen(from, to) };
}

export const CLAIM_TYPES = ["FORM_19", "FORM_31", "FORM_10C", "FORM_10D", "FORM_13", "OTHER"] as const;
export type ClaimType = (typeof CLAIM_TYPES)[number];
export const CLAIM_TYPE_LABEL: Record<ClaimType, string> = {
  FORM_19: "Form 19: Final settlement",
  FORM_31: "Form 31: Partial withdrawal",
  FORM_10C: "Form 10C: Pension withdrawal",
  FORM_10D: "Form 10D: Monthly pension",
  FORM_13: "Form 13: Transfer",
  OTHER: "Other",
};
