import { describe, expect, it } from "vitest";
import type { FixStep } from "@/lib/kb/schema";
import { stepHash, stepStatuses, summarise, type SignoffRow } from "@/lib/signoff/status";

const steps: FixStep[] = [
  { text: "Compare the name on every record.", actor: "member", verification: "secondary", sourceIds: ["S_A"] },
  { text: "Correct the name online with Aadhaar OTP.", actor: "member", verification: "official", sourceIds: ["S_B"] },
  { text: "Ask the employer to approve the change.", actor: "employer", verification: "needs_expert_verification", sourceIds: [] },
];
const R = "NAME_MISMATCH";
let t = 0;
const row = (i: number, over: Partial<SignoffRow> = {}): SignoffRow => ({
  reasonId: R, stepIndex: i, stepHash: stepHash(R, steps[i]), stepText: steps[i].text,
  decision: "approved", note: "", actorId: "exp_a", expertName: "A", updatedAt: new Date(2026, 11, 1, 0, 0, t++),
  ...over,
});

describe("stepHash", () => {
  it("is stable and ignores source order", () => {
    const a = { ...steps[0], sourceIds: ["S_A", "S_B"] };
    const b = { ...steps[0], sourceIds: ["S_B", "S_A"] };
    expect(stepHash(R, a)).toBe(stepHash(R, b));
    expect(stepHash(R, a)).toMatch(/^[0-9a-f]{24}$/);
  });
  it.each([
    ["text", { text: "Compare the names on every record." }],
    ["actor", { actor: "employer" as const }],
    ["verification", { verification: "official" as const }],
    ["sources", { sourceIds: ["S_C"] }],
    ["note", { note: "Only for UANs after 2017." }],
  ])("changes when the %s changes", (_, change) => {
    expect(stepHash(R, { ...steps[0], ...change })).not.toBe(stepHash(R, steps[0]));
  });
  it("differs between reasons for the same wording", () => {
    expect(stepHash("DOB_MISMATCH", steps[0])).not.toBe(stepHash(R, steps[0]));
  });
});

describe("stepStatuses", () => {
  it("is none when nobody reviewed", () => {
    expect(stepStatuses(R, steps, []).map((s) => s.state)).toEqual(["none", "none", "none"]);
  });

  it("signs off on approval and lists approvers newest first", () => {
    const s = stepStatuses(R, steps, [row(0), row(0, { actorId: "exp_b", expertName: "B" })]);
    expect(s[0].state).toBe("signed_off");
    expect(s[0].approvals.map((a) => a.expertName)).toEqual(["B", "A"]);
    expect(s[1].state).toBe("none");
  });

  it("an open flag wins over approvals", () => {
    const s = stepStatuses(R, steps, [row(2), row(2, { actorId: "exp_b", expertName: "B", decision: "flagged", note: "Not needed since 2025." })]);
    expect(s[2].state).toBe("flagged");
    expect(s[2].flags[0].note).toBe("Not needed since 2025.");
    expect(s[2].approvals).toHaveLength(1);
  });

  it("is outdated when only an older wording was reviewed", () => {
    const s = stepStatuses(R, steps, [row(1, { stepHash: "f".repeat(24), stepText: "Old wording" })]);
    expect(s[1].state).toBe("outdated");
    expect(s[1].previous).toMatchObject({ stepText: "Old wording", decision: "approved", expertName: "A" });
    expect(s[1].approvals).toHaveLength(0);
  });

  it("a step that only moved keeps its sign-off and does not make its new slot outdated", () => {
    const moved = [steps[2], steps[0], steps[1]];
    const s = stepStatuses(R, moved, [row(0), row(1)]);
    expect(s.map((x) => x.state)).toEqual(["none", "signed_off", "signed_off"]);
  });

  it("ignores rows for other reasons and unknown experts get a placeholder name", () => {
    const s = stepStatuses(R, steps, [row(0, { reasonId: "DOB_MISMATCH" }), row(1, { expertName: null })]);
    expect(s[0].state).toBe("none");
    expect(s[1].approvals[0].expertName).toBe("Former expert");
  });

  it("summarise counts each state", () => {
    const s = stepStatuses(R, steps, [row(0), row(1, { decision: "flagged", note: "x" })]);
    expect(summarise(s)).toEqual({ steps: 3, signed_off: 1, flagged: 1, outdated: 0, none: 1 });
  });
});
