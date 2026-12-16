import { desc, eq, sql } from "drizzle-orm";
import { assertExpert } from "@/lib/cases/repo";
import { hashRejection } from "@/lib/cases/pii";
import { cleanText } from "@/lib/classifier/normalize";
import { db, schema } from "@/lib/db/client";
import { maskPii } from "@/lib/pii/mask";
import { verdictOf, type Verdict } from "./verdict";

const { classificationFeedback: fb, experts } = schema;

export interface FeedbackInput {
  remarkText: string;
  predictedStatus: string;
  method: string;
  predicted: { id: string; confidence: string; source: string }[];
  correctReasonIds: string[];
  note?: string;
  actorId: string;
}

/** Saves (or updates) one expert's verdict on one remark. Text is re-masked server-side. */
export async function saveFeedback(input: FeedbackInput): Promise<{ id: string; verdict: Verdict }> {
  await assertExpert(input.actorId);
  const remark = cleanText(maskPii(input.remarkText).text);
  const note = cleanText(maskPii(input.note ?? "").text);
  const correct = [...new Set(input.correctReasonIds)];
  const verdict = verdictOf(input.predicted.map((p) => p.id), correct);
  const values = {
    textHash: hashRejection(remark),
    remarkText: remark,
    predictedStatus: input.predictedStatus,
    method: input.method,
    predicted: input.predicted,
    correctReasonIds: correct,
    verdict,
    note,
    actorId: input.actorId,
  };
  const [row] = await db()
    .insert(fb)
    .values(values)
    .onConflictDoUpdate({ target: [fb.textHash, fb.actorId], set: { ...values, updatedAt: sql`now()` } })
    .returning({ id: fb.id });
  return { id: row.id, verdict };
}

export interface FeedbackItem {
  id: string;
  remarkText: string;
  predictedStatus: string;
  method: string;
  predicted: { id: string; confidence: string; source: string }[];
  correctReasonIds: string[];
  verdict: Verdict;
  note: string;
  expertName: string | null;
  updatedAt: string;
}

export interface FeedbackOverview {
  totals: Record<Verdict, number> & { total: number };
  /** Per reason: times the decoder named it wrongly, and times it missed it. */
  byReason: { reasonId: string; falsePositives: number; misses: number }[];
  items: FeedbackItem[];
}

export async function feedbackOverview({ onlyCorrections = false, limit = 100 } = {}): Promise<FeedbackOverview> {
  const [counts, rows] = await Promise.all([
    db().select({ verdict: fb.verdict, n: sql<number>`count(*)::int` }).from(fb).groupBy(fb.verdict),
    db()
      .select({
        id: fb.id, remarkText: fb.remarkText, predictedStatus: fb.predictedStatus, method: fb.method,
        predicted: fb.predicted, correctReasonIds: fb.correctReasonIds, verdict: fb.verdict, note: fb.note,
        expertName: experts.name, updatedAt: fb.updatedAt,
      })
      .from(fb)
      .leftJoin(experts, eq(fb.actorId, experts.id))
      .orderBy(desc(fb.updatedAt))
      .limit(500),
  ]);

  const totals = { total: 0, correct: 0, partly: 0, wrong: 0, missed: 0 };
  for (const c of counts) {
    totals[c.verdict as Verdict] = c.n;
    totals.total += c.n;
  }

  const per = new Map<string, { falsePositives: number; misses: number }>();
  const bump = (id: string, k: "falsePositives" | "misses") => {
    const e = per.get(id) ?? { falsePositives: 0, misses: 0 };
    e[k]++;
    per.set(id, e);
  };
  for (const r of rows) {
    const p = new Set(r.predicted.map((x) => x.id));
    const c = new Set(r.correctReasonIds);
    p.forEach((id) => !c.has(id) && bump(id, "falsePositives"));
    c.forEach((id) => !p.has(id) && bump(id, "misses"));
  }
  const byReason = [...per]
    .map(([reasonId, v]) => ({ reasonId, ...v }))
    .sort((a, b) => b.falsePositives + b.misses - (a.falsePositives + a.misses));

  const items = rows
    .filter((r) => !onlyCorrections || r.verdict !== "correct")
    .slice(0, limit)
    .map((r) => ({ ...r, verdict: r.verdict as Verdict, updatedAt: r.updatedAt.toISOString() }));
  return { totals, byReason, items };
}
