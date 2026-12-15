import { describe, expect, it } from "vitest";
import { STAGES, allowedNext, checkTransition, type Stage } from "@/lib/cases/stages";

const ok = (from: Stage, to: Stage, note?: string) => checkTransition(from, to, note).ok;

describe("stage transitions", () => {
  it("happy path to payout", () => {
    expect(ok("REJECTED", "DOCS_PENDING")).toBe(true);
    expect(ok("DOCS_PENDING", "READY_TO_REFILE")).toBe(true);
    expect(ok("READY_TO_REFILE", "REFILED")).toBe(true);
    expect(ok("REFILED", "SETTLED")).toBe(true);
  });

  it("can't jump Rejected -> Settled or Refiled", () => {
    const r = checkTransition("REJECTED", "SETTLED");
    expect(r).toMatchObject({ ok: false, code: "NOT_ALLOWED" });
    expect(ok("REJECTED", "REFILED")).toBe(false);
    expect(ok("DOCS_PENDING", "SETTLED")).toBe(false);
    expect(ok("DOCS_PENDING", "REFILED")).toBe(false);
  });

  it("only Refiled can become Settled", () => {
    for (const s of STAGES) expect(ok(s, "SETTLED"), s).toBe(s === "REFILED");
  });

  it("settled can only be reopened (to Rejected) with a reason", () => {
    expect(allowedNext("SETTLED")).toEqual(["REJECTED"]);
    expect(checkTransition("SETTLED", "REJECTED")).toMatchObject({ ok: false, code: "NOTE_REQUIRED" });
    expect(checkTransition("SETTLED", "REJECTED", "  ")).toMatchObject({ ok: false, code: "NOTE_REQUIRED" });
    expect(checkTransition("SETTLED", "REJECTED", "Amount returned by bank")).toEqual({ ok: true, reopen: true });
    expect(ok("SETTLED", "DOCS_PENDING", "some reason")).toBe(false);
  });

  it("escalation is possible from every open stage and needs a reason", () => {
    for (const s of ["REJECTED", "DOCS_PENDING", "READY_TO_REFILE", "REFILED"] as Stage[]) {
      expect(checkTransition(s, "ESCALATED")).toMatchObject({ ok: false, code: "NOTE_REQUIRED" });
      expect(ok(s, "ESCALATED", "Employer unresponsive 3 weeks")).toBe(true);
    }
    expect(ok("SETTLED", "ESCALATED", "reason here")).toBe(false);
  });

  it("escalated returns into the workflow but not straight to Settled", () => {
    expect(ok("ESCALATED", "DOCS_PENDING")).toBe(true);
    expect(ok("ESCALATED", "REFILED")).toBe(true);
    expect(ok("ESCALATED", "SETTLED")).toBe(false);
  });

  it("re-rejection after refiling is allowed", () => {
    expect(ok("REFILED", "REJECTED")).toBe(true);
  });

  it("same stage is rejected", () => {
    expect(checkTransition("REFILED", "REFILED")).toMatchObject({ ok: false, code: "SAME_STAGE" });
  });

  it("every stage has at least one exit and messages name the allowed options", () => {
    for (const s of STAGES) expect(allowedNext(s).length).toBeGreaterThan(0);
    const r = checkTransition("REJECTED", "SETTLED");
    expect(!r.ok && r.message).toContain("Docs pending");
  });
});
