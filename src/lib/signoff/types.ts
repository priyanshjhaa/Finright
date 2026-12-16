/** Shared by server and client: no Node imports here. */
export type Decision = "approved" | "flagged";
export type SignoffState = "signed_off" | "flagged" | "outdated" | "none";

export interface SignoffEntry {
  actorId: string;
  expertName: string;
  note: string;
  at: string;
}

export interface StepSignoff {
  stepIndex: number;
  stepHash: string;
  state: SignoffState;
  approvals: SignoffEntry[];
  flags: SignoffEntry[];
  /** Latest review of an earlier version of this step (state "outdated" only). */
  previous?: SignoffEntry & { decision: Decision; stepText: string };
}

export interface SignoffOverview {
  byReason: Record<string, StepSignoff[]>;
  totals: Record<SignoffState, number> & { steps: number };
}
