/**
 * FAKE demo data: 4 experts and 18 cases spread across every stage. All names, UANs and numbers
 * are invented. Used by `npm run db:seed` and the nightly demo reset.
 */
import { sql } from "drizzle-orm";
import { classify } from "@/lib/classifier";
import { hashRejection, hashUan, maskName, maskUan } from "@/lib/cases/pii";
import { checkTransition, type ClaimType, type Stage } from "@/lib/cases/stages";
import { db, schema } from "@/lib/db/client";
import { verdictOf } from "@/lib/feedback/verdict";
import { reasonById } from "@/lib/kb";
import { stepHash } from "@/lib/signoff/status";
import { buildChecklist } from "@/lib/cases/documents";

const { experts, cases, caseReasons, caseEvents, caseDocuments, classificationFeedback, stepSignoffs } = schema;

const EXPERTS = [
  { id: "exp_ananya", name: "Ananya Rao", initials: "AR" },
  { id: "exp_imran", name: "Imran Shaikh", initials: "IS" },
  { id: "exp_meera", name: "Meera Pillai", initials: "MP" },
  { id: "exp_rohit", name: "Rohit Desai", initials: "RD" },
];

interface SeedCase {
  name: string;
  uan: string;
  claim: ClaimType;
  text: string;
  expert: string | null;
  /** Stage path after REJECTED; notes for moves that need them. */
  path: { to: Stage; note?: string; by?: string }[];
  daysAgo: number;
  notes?: string;
}

const C: SeedCase[] = [
  { name: "Rahul Verma", uan: "100200300401", claim: "FORM_19", expert: "exp_ananya", daysAgo: 1, path: [],
    text: "Remarks: Date of exit not updated. Member has left service but DOE not available for member id." },
  { name: "Sneha Kulkarni", uan: "100200300402", claim: "FORM_31", expert: "exp_imran", daysAgo: 2, path: [],
    text: "Claim rejected: Member name mismatch with Aadhaar. FATHERs NAME DIFFERS." },
  { name: "Arjun Nair", uan: "100200300403", claim: "FORM_19", expert: null, daysAgo: 0, path: [],
    text: "Invalid Bank Account Number. Kindly update your bank account details through self mode or employer" },
  { name: "Pooja Iyer", uan: "100200300404", claim: "FORM_19", expert: "exp_meera", daysAgo: 3, path: [],
    text: "Claim Status: Rejected\nReason: OK" },
  { name: "Vikram Singh", uan: "100200300405", claim: "FORM_31", expert: "exp_rohit", daysAgo: 6,
    path: [{ to: "DOCS_PENDING" }], notes: "Asked member for updated Aadhaar copy. Waiting.",
    text: "Date of birth mismatch between EPFO records and Aadhaar. DOB does not match." },
  { name: "Kavya Menon", uan: "100200300406", claim: "FORM_19", expert: "exp_ananya", daysAgo: 9,
    path: [{ to: "DOCS_PENDING" }],
    text: "KYC Pending for Approval. PAN not verified, Form 15G not uploaded." },
  { name: "Siddharth Joshi", uan: "100200300407", claim: "FORM_13", expert: "exp_imran", daysAgo: 12,
    path: [{ to: "DOCS_PENDING" }],
    text: "Transfer claim rejected due to service overlap. WARNING-520160 MULTIPLE MEMBERID FOR SAME BANK ACCOUNT" },
  { name: "Neha Gupta", uan: "100200300408", claim: "FORM_19", expert: "exp_meera", daysAgo: 8,
    path: [{ to: "DOCS_PENDING" }, { to: "READY_TO_REFILE" }],
    text: "Aadhaar is not available against UAN, Kindly seed Aadhaar through employer" },
  { name: "Aditya Patil", uan: "100200300409", claim: "FORM_31", expert: "exp_rohit", daysAgo: 5,
    path: [{ to: "READY_TO_REFILE" }], notes: "Member marked exit themselves via portal. Refile Monday.",
    text: "DOE not updated by employer, claim cannot be processed." },
  { name: "Ritika Sharma", uan: "100200300410", claim: "FORM_19", expert: "exp_ananya", daysAgo: 15,
    path: [{ to: "DOCS_PENDING" }, { to: "READY_TO_REFILE" }, { to: "REFILED" }],
    text: "IFSC code invalid. Bank account not verified by NPCI." },
  { name: "Manoj Yadav", uan: "100200300411", claim: "FORM_10C", expert: "exp_imran", daysAgo: 11,
    path: [{ to: "READY_TO_REFILE" }, { to: "REFILED" }],
    text: "UAN CLAIM - CANCELLED CHEQUE NOT AS PER KYC BANK DETAILS" },
  { name: "Deepa Reddy", uan: "100200300412", claim: "FORM_19", expert: "exp_meera", daysAgo: 20,
    path: [{ to: "DOCS_PENDING" }, { to: "READY_TO_REFILE" }, { to: "REFILED" }],
    text: "Member name mismatch. Date of exit not updated." },
  { name: "Karan Malhotra", uan: "100200300413", claim: "FORM_19", expert: "exp_rohit", daysAgo: 30,
    path: [{ to: "DOCS_PENDING" }, { to: "READY_TO_REFILE" }, { to: "REFILED" }, { to: "SETTLED" }],
    text: "Name does not match with Aadhaar records." },
  { name: "Lakshmi Krishnan", uan: "100200300414", claim: "FORM_31", expert: "exp_ananya", daysAgo: 25,
    path: [{ to: "READY_TO_REFILE" }, { to: "REFILED" }, { to: "SETTLED" }],
    text: "CLAIM ALREADY SETTLED" },
  { name: "Farhan Qureshi", uan: "100200300415", claim: "FORM_19", expert: "exp_imran", daysAgo: 40,
    path: [{ to: "DOCS_PENDING" }, { to: "READY_TO_REFILE" }, { to: "REFILED" }, { to: "SETTLED" }],
    text: "NOT ELIGIBLE-INSUFFICIENT SERVICE. Previous member id not transferred." },
  { name: "Priya Banerjee", uan: "100200300416", claim: "FORM_19", expert: "exp_meera", daysAgo: 18,
    path: [{ to: "DOCS_PENDING" }, { to: "ESCALATED", note: "Previous employer closed; nobody to mark exit. Raised EPFiGMS grievance." }],
    text: "Date of exit not available. No contribution was received date of exit updation is not possible please contact your employer" },
  { name: "Suresh Pandey", uan: "100200300417", claim: "FORM_10C", expert: "exp_rohit", daysAgo: 22,
    path: [{ to: "ESCALATED", note: "Third rejection with vague remark. Escalated to senior expert." }],
    text: "Claim rejected - discrepancies found" },
  { name: "Ayesha Khan", uan: "100200300418", claim: "FORM_19", expert: "exp_ananya", daysAgo: 35,
    path: [
      { to: "READY_TO_REFILE" }, { to: "REFILED" }, { to: "SETTLED" },
      { to: "REJECTED", note: "Settled but amount returned by bank (account closed). Reopened." },
    ],
    text: "Bank account mismatch. Account number mismatch with KYC." },
];

/** Fake expert answers to "Was this right?", so the feedback page has something to show. */
const FEEDBACK: { text: string; correct: string[]; by: string; note?: string; daysAgo: number }[] = [
  { text: "Claim rejected: Member name mismatch with Aadhaar.", correct: ["NAME_MISMATCH"], by: "exp_ananya", daysAgo: 6 },
  { text: "Rejected - bank account number not matching, kindly update", correct: ["BANK_DETAILS_MISMATCH"], by: "exp_imran", daysAgo: 5 },
  { text: "Claim rejected. Name and date of birth as per Aadhaar do not match", correct: ["NAME_MISMATCH", "DOB_MISMATCH"], by: "exp_meera", daysAgo: 4,
    note: "Both fields were wrong; the decoder only caught the DOB." },
  { text: "Member's previous PF balance was never transferred to the current employer, claim rejected", correct: ["SERVICE_OVERLAP_MULTIPLE_IDS"], by: "exp_rohit", daysAgo: 3,
    note: "Old member ID not merged. Handle as multiple IDs (Form 13 first)." },
  { text: "Claim rejected. Cheque leaf uploaded is of a joint account", correct: ["BANK_DETAILS_MISMATCH"], by: "exp_imran", daysAgo: 2,
    note: "Joint-account cheques are refused; member must use an account in their own name." },
  { text: "Claim rejected. KYC pending for approval at employer level", correct: ["KYC_INCOMPLETE"], by: "exp_ananya", daysAgo: 1 },
];

/**
 * Fake expert sign-offs on KB fix steps, so the knowledge base shows every state:
 * signed off, flagged, and one step whose wording changed after it was signed off (`staleText`).
 */
const SIGNOFFS: { reason: string; steps: number[]; by: string; daysAgo: number; flag?: string; staleText?: string }[] = [
  { reason: "NAME_MISMATCH", steps: [0, 1, 2, 3, 4, 5], by: "exp_ananya", daysAgo: 9 },
  { reason: "NAME_MISMATCH", steps: [0, 2], by: "exp_meera", daysAgo: 7 },
  { reason: "BANK_DETAILS_MISMATCH", steps: [0, 1, 2, 3], by: "exp_imran", daysAgo: 6 },
  { reason: "BANK_DETAILS_MISMATCH", steps: [4], by: "exp_rohit", daysAgo: 4,
    flag: "Ask the member for the bank statement for the settlement date before raising a grievance." },
  { reason: "KYC_INCOMPLETE", steps: [0, 1, 3], by: "exp_ananya", daysAgo: 5 },
  { reason: "NOT_ELIGIBLE", steps: [3], by: "exp_meera", daysAgo: 2,
    flag: "Still awaiting notification. Don't promise the 2-month wait to members yet." },
  { reason: "DOB_MISMATCH", steps: [3], by: "exp_meera", daysAgo: 12,
    staleText: "Large DOB changes need extra documents. (earlier wording)" },
];

export interface SeedResult {
  seeded: boolean;
  /** Case count found when seeding was skipped. */
  existing?: number;
  experts?: number;
  cases?: number;
  feedback?: number;
  signoffs?: number;
  stages?: Record<string, number>;
}

/**
 * Seeds the demo data. Without `reset` it does nothing if any case exists.
 * With `reset` it wipes ALL cases, experts and history first. Runs in one transaction,
 * so visitors never see a half-empty board.
 */
export async function seedDemo({ reset = false }: { reset?: boolean } = {}): Promise<SeedResult> {
  return db().transaction(async (d) => {
    const [{ n }] = await d.select({ n: sql<number>`count(*)::int` }).from(cases);
    if (n > 0 && !reset) return { seeded: false, existing: n };
    if (reset) await d.execute(sql`truncate ${stepSignoffs}, ${classificationFeedback}, ${caseDocuments}, ${caseEvents}, ${caseReasons}, ${cases}, ${experts} restart identity cascade`);

    await d.insert(experts).values(EXPERTS);

    const DAY = 86_400_000;
    for (const c of C) {
      const result = await classify(c.text, { llm: null });
      const created = new Date(Date.now() - c.daysAgo * DAY - 3 * 3_600_000);
      const step = c.path.length ? Math.max(1, Math.floor((c.daysAgo * DAY) / (c.path.length + 1))) : 0;

      // Walk the path through the real state machine so seed data can never contain an illegal history.
      let stage: Stage = "REJECTED";
      const events: (typeof caseEvents.$inferInsert)[] = [];
      let t = created.getTime();
      for (const p of c.path) {
        const chk = checkTransition(stage, p.to, p.note);
        if (!chk.ok) throw new Error(`Seed path invalid for ${c.name}: ${chk.message}`);
        t += step;
        events.push({
          caseId: "", actorId: p.by ?? c.expert ?? "exp_ananya",
          type: chk.reopen ? "reopened" : "stage_changed", fromStage: stage, toStage: p.to,
          message: p.note ?? null, createdAt: new Date(t),
        });
        stage = p.to;
      }

      const reasons = result.status === "identified" ? result.reasons : [...result.reasons, ...result.possibleReasons];
      const [row] = await d.insert(cases).values({
        memberNameMasked: maskName(c.name),
        uanMasked: maskUan(c.uan),
        uanHash: hashUan(c.uan),
        claimType: c.claim,
        rejectionText: result.maskedText,
        rejectionHash: hashRejection(result.maskedText),
        classification: { status: result.status, method: result.method, ai: result.ai.status },
        stage,
        assignedExpertId: c.expert,
        notes: c.notes ?? "",
        version: 1 + events.length,
        createdAt: created,
        updatedAt: new Date(t),
        stageChangedAt: new Date(t),
      }).returning({ id: cases.id });

      // Documents: cases that reached refiling have every item sorted (the app enforces this);
      // "Docs pending" cases have the first one in and the rest outstanding.
      const reachedRefile = c.path.some((p) => p.to === "READY_TO_REFILE" || p.to === "REFILED");
      const docs = buildChecklist(reasons.map((r) => r.id), [], (id) => reasonById.get(id));
      const docRows = docs.flatMap((doc, i) => {
        const status = reachedRefile ? (doc.when.length ? "not_needed" : "received") : stage === "DOCS_PENDING" && i === 0 ? "received" : null;
        return status
          ? [{ caseId: row.id, key: doc.key, name: doc.name, custom: false, status, updatedBy: c.expert ?? "exp_ananya", updatedAt: new Date(created.getTime() + 2 * 3_600_000) }]
          : [];
      });
      if (docRows.length) await d.insert(caseDocuments).values(docRows);

      if (reasons.length) {
        await d.insert(caseReasons).values(reasons.map((r) => ({ caseId: row.id, reasonId: r.id, confidence: r.confidence, source: r.source })));
      }
      await d.insert(caseEvents).values([
        { caseId: row.id, actorId: c.expert ?? "exp_ananya", type: "created", toStage: "REJECTED", createdAt: created,
          message: `Case created (${result.status === "identified" ? `${reasons.length} reason(s) detected` : result.status === "needs_review" ? "needs expert review" : "no known reason detected"})` },
        ...(c.expert ? [{ caseId: row.id, actorId: c.expert, type: "assigned" as const, createdAt: new Date(created.getTime() + 60_000),
          message: `Assigned to ${EXPERTS.find((e) => e.id === c.expert)!.name}` }] : []),
        ...events.map((e) => ({ ...e, caseId: row.id })),
      ]);
    }

    for (const f of FEEDBACK) {
      const r = await classify(f.text, { llm: null });
      const at = new Date(Date.now() - f.daysAgo * DAY);
      await d.insert(classificationFeedback).values({
        textHash: hashRejection(r.maskedText),
        remarkText: r.maskedText,
        predictedStatus: r.status,
        method: r.method,
        predicted: r.reasons.map((x) => ({ id: x.id, confidence: x.confidence, source: x.source })),
        correctReasonIds: f.correct,
        verdict: verdictOf(r.reasons.map((x) => x.id), f.correct),
        note: f.note ?? "",
        actorId: f.by,
        createdAt: at,
        updatedAt: at,
      });
    }

    const signoffRows: (typeof stepSignoffs.$inferInsert)[] = [];
    for (const g of SIGNOFFS) {
      const at = new Date(Date.now() - g.daysAgo * DAY);
      for (const i of g.steps) {
        const step = reasonById.get(g.reason)?.fixSteps[i];
        if (!step) throw new Error(`Seed sign-off points at a missing step: ${g.reason} #${i}`);
        signoffRows.push({
          reasonId: g.reason, stepIndex: i,
          // A hash no current step has, standing in for an older version of the step.
          stepHash: g.staleText ? "0".repeat(24) : stepHash(g.reason, step),
          stepText: g.staleText ?? step.text,
          decision: g.flag ? "flagged" : "approved", note: g.flag ?? "",
          actorId: g.by, createdAt: at, updatedAt: at,
        });
      }
    }
    await d.insert(stepSignoffs).values(signoffRows);

    const stages = await d.select({ stage: cases.stage, n: sql<number>`count(*)::int` }).from(cases).groupBy(cases.stage);
    return { seeded: true, experts: EXPERTS.length, cases: C.length, feedback: FEEDBACK.length, signoffs: signoffRows.length, stages: Object.fromEntries(stages.map((s) => [s.stage, s.n])) };
  });
}
