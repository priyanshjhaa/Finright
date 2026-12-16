import { and, asc, desc, eq, getTableColumns, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { classify, type ClassifyResult } from "@/lib/classifier";
import { db, schema } from "@/lib/db/client";
import { reasonById } from "@/lib/kb";
import { maskPii } from "@/lib/pii/mask";
import { buildChecklist, docProgress, docsBlock, type ChecklistItem, type DocRow, type DocStatus } from "./documents";
import { STAGES, checkTransition, type ClaimType, type Stage } from "./stages";
import { hashRejection, hashUan, maskName, maskUan, normalizeUan } from "./pii";

const { cases, caseReasons, caseEvents, caseDocuments, experts } = schema;

export class CaseError extends Error {
  constructor(
    public code: "NOT_FOUND" | "CONFLICT" | "INVALID_TRANSITION" | "VALIDATION" | "DUPLICATE",
    message: string,
    public data?: unknown,
  ) {
    super(message);
  }
}

export type CaseRow = typeof cases.$inferSelect;
export interface CaseSummary {
  id: string;
  ref: string;
  memberNameMasked: string;
  uanMasked: string;
  claimType: ClaimType;
  stage: Stage;
  assignedExpertId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  stageChangedAt: string;
  reasons: { reasonId: string; confidence: string; source: string }[];
  classificationStatus: string;
  /** Document checklist progress (removed items excluded). */
  docs: { done: number; total: number };
}
export interface CaseEventView {
  id: number;
  type: string;
  fromStage: Stage | null;
  toStage: Stage | null;
  message: string | null;
  actorId: string | null;
  actorName: string | null;
  createdAt: string;
}
export interface CaseDetail extends CaseSummary {
  rejectionText: string;
  notes: string;
  classification: CaseRow["classification"];
  events: CaseEventView[];
  documents: ChecklistItem[];
}

export const refOf = (n: number) => `R2R-${n}`;

async function reasonsFor(ids: string[]) {
  if (!ids.length) return new Map<string, CaseSummary["reasons"]>();
  const rows = await db().select().from(caseReasons).where(inArray(caseReasons.caseId, ids));
  const m = new Map<string, CaseSummary["reasons"]>();
  for (const r of rows) {
    if (!m.has(r.caseId)) m.set(r.caseId, []);
    m.get(r.caseId)!.push({ reasonId: r.reasonId, confidence: r.confidence, source: r.source });
  }
  return m;
}

const checklistFor = (reasons: CaseSummary["reasons"], rows: DocRow[]) =>
  buildChecklist(reasons.map((r) => r.reasonId), rows, (id) => reasonById.get(id));

function toSummary(c: CaseRow, reasons: CaseSummary["reasons"], docRows: DocRow[]): CaseSummary {
  const { done, total } = docProgress(checklistFor(reasons, docRows));
  return {
    id: c.id,
    ref: refOf(c.number),
    memberNameMasked: c.memberNameMasked,
    uanMasked: c.uanMasked,
    claimType: c.claimType,
    stage: c.stage,
    assignedExpertId: c.assignedExpertId,
    version: c.version,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    stageChangedAt: c.stageChangedAt.toISOString(),
    reasons,
    classificationStatus: c.classification.status,
    docs: { done, total },
  };
}

// ───────────────────────────── experts ─────────────────────────────
export async function listExperts() {
  return db().select().from(experts).orderBy(asc(experts.name));
}

export async function assertExpert(id: string) {
  const [e] = await db().select({ id: experts.id }).from(experts).where(eq(experts.id, id));
  if (!e) throw new CaseError("VALIDATION", "Pick who you are acting as (unknown expert).");
}

// ───────────────────────────── list / get ─────────────────────────────
export interface ListFilters {
  q?: string;
  stage?: Stage;
  reason?: string;
  expert?: string;
}

export async function listCases(f: ListFilters = {}): Promise<CaseSummary[]> {
  const where: SQL[] = [];
  if (f.stage) where.push(eq(cases.stage, f.stage));
  if (f.expert === "unassigned") where.push(sql`${cases.assignedExpertId} is null`);
  else if (f.expert) where.push(eq(cases.assignedExpertId, f.expert));
  if (f.reason) {
    where.push(
      sql`exists (select 1 from ${caseReasons} cr where cr.case_id = ${cases.id} and cr.reason_id = ${f.reason})`,
    );
  }
  const q = f.q?.trim();
  if (q) {
    const uan = normalizeUan(q);
    if (uan) {
      where.push(eq(cases.uanHash, hashUan(uan)));
    } else {
      const like = `%${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
      const refNum = q.match(/^(?:r2r-?)?(\d{1,7})$/i)?.[1];
      where.push(
        or(
          ilike(cases.memberNameMasked, like),
          ilike(cases.rejectionText, like),
          ilike(cases.uanMasked, like),
          ...(refNum ? [eq(cases.number, Number(refNum))] : []),
        )!,
      );
    }
  }
  // One round trip: each case's reasons come back as a JSON array on the same row.
  const rows = await db()
    .select({
      ...getTableColumns(cases),
      reasons: sql<CaseSummary["reasons"]>`coalesce((
        select json_agg(json_build_object('reasonId', cr.reason_id, 'confidence', cr.confidence, 'source', cr.source))
        from ${caseReasons} cr where cr.case_id = ${cases.id}
      ), '[]'::json)`,
      docRows: sql<DocRow[]>`coalesce((
        select json_agg(json_build_object('key', d.key, 'name', d.name, 'custom', d.custom, 'status', d.status,
          'updatedByName', null, 'updatedAt', d.updated_at))
        from ${caseDocuments} d where d.case_id = ${cases.id}
      ), '[]'::json)`,
    })
    .from(cases)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(cases.updatedAt))
    .limit(500);
  return rows.map(({ reasons, docRows, ...r }) => toSummary(r, reasons, docRows));
}

export async function getCase(id: string): Promise<CaseDetail> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new CaseError("NOT_FOUND", "Case not found.");
  // The case, its reasons, documents and history are independent: fetch them all at once.
  const [[c], rs, docRows, events] = await Promise.all([
    db().select().from(cases).where(eq(cases.id, id)),
    reasonsFor([id]),
    docRowsFor(id),
    db()
      .select({
        id: caseEvents.id, type: caseEvents.type, fromStage: caseEvents.fromStage, toStage: caseEvents.toStage,
        message: caseEvents.message, actorId: caseEvents.actorId, actorName: experts.name, createdAt: caseEvents.createdAt,
      })
      .from(caseEvents)
      .leftJoin(experts, eq(experts.id, caseEvents.actorId))
      .where(eq(caseEvents.caseId, id))
      .orderBy(desc(caseEvents.createdAt), desc(caseEvents.id)),
  ]);
  if (!c) throw new CaseError("NOT_FOUND", "Case not found.");
  const reasons = rs.get(id) ?? [];
  return {
    ...toSummary(c, reasons, docRows),
    rejectionText: c.rejectionText,
    notes: c.notes,
    classification: c.classification,
    events: events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })),
    documents: checklistFor(reasons, docRows),
  };
}

async function docRowsFor(id: string): Promise<DocRow[]> {
  const rows = await db()
    .select({
      key: caseDocuments.key, name: caseDocuments.name, custom: caseDocuments.custom, status: caseDocuments.status,
      updatedByName: experts.name, updatedAt: caseDocuments.updatedAt,
    })
    .from(caseDocuments)
    .leftJoin(experts, eq(experts.id, caseDocuments.updatedBy))
    .where(eq(caseDocuments.caseId, id))
    .orderBy(asc(caseDocuments.updatedAt));
  return rows.map((r) => ({ ...r, status: r.status as DocStatus, updatedAt: r.updatedAt.toISOString() }));
}

// ───────────────────────────── create ─────────────────────────────
export interface CreateInput {
  memberName: string;
  uan: string;
  claimType: ClaimType;
  rejectionText: string;
  assignedExpertId?: string | null;
  actorId: string;
  /** User saw the duplicate warning and chose to create anyway. */
  confirmDuplicate?: boolean;
}

export async function createCase(input: CreateInput, opts: { classifyFn?: typeof classify } = {}) {
  const uan = normalizeUan(input.uan);
  if (!uan) throw new CaseError("VALIDATION", "UAN must be 12 digits.");
  const name = input.memberName.trim();
  if (name.length < 2) throw new CaseError("VALIDATION", "Enter the member's name.");
  await assertExpert(input.actorId);
  if (input.assignedExpertId) await assertExpert(input.assignedExpertId);

  // Classify server-side: never trust reasons sent by a client.
  const result: ClassifyResult = await (opts.classifyFn ?? classify)(input.rejectionText);
  if (result.status === "invalid_input") throw new CaseError("VALIDATION", result.inputIssue!.message);

  const uanHash = hashUan(uan);
  const rejectionHash = hashRejection(result.maskedText);

  if (!input.confirmDuplicate) {
    const [dup] = await db()
      .select({ id: cases.id, number: cases.number, stage: cases.stage, createdAt: cases.createdAt })
      .from(cases)
      .where(and(eq(cases.uanHash, uanHash), eq(cases.rejectionHash, rejectionHash)))
      .orderBy(desc(cases.createdAt))
      .limit(1);
    if (dup) {
      throw new CaseError("DUPLICATE", `A case with the same UAN and rejection already exists (${refOf(dup.number)}).`, {
        id: dup.id, ref: refOf(dup.number), stage: dup.stage, createdAt: dup.createdAt.toISOString(),
      });
    }
  }

  const reasons = result.status === "identified" ? result.reasons : [...result.reasons, ...result.possibleReasons];
  return db().transaction(async (tx) => {
    const [row] = await tx
      .insert(cases)
      .values({
        memberNameMasked: maskName(name),
        uanMasked: maskUan(uan),
        uanHash,
        claimType: input.claimType,
        rejectionText: result.maskedText,
        rejectionHash,
        classification: { status: result.status, method: result.method, ai: result.ai.status },
        assignedExpertId: input.assignedExpertId || null,
      })
      .returning();
    if (reasons.length) {
      await tx.insert(caseReasons).values(
        reasons.map((r) => ({ caseId: row.id, reasonId: r.id, confidence: r.confidence, source: r.source })),
      );
    }
    const label =
      result.status === "identified" ? `${reasons.length} reason(s) detected`
      : result.status === "needs_review" ? "needs expert review"
      : "no known reason detected";
    await tx.insert(caseEvents).values({
      caseId: row.id, actorId: input.actorId, type: "created", toStage: "REJECTED",
      message: `Case created (${label})${input.confirmDuplicate ? " despite duplicate warning" : ""}`,
    });
    return { id: row.id, ref: refOf(row.number) };
  });
}

// ───────────────────────────── writes with optimistic locking ─────────────────────────────
async function currentOrThrow(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new CaseError("NOT_FOUND", "Case not found.");
  const [c] = await db().select().from(cases).where(eq(cases.id, id));
  if (!c) throw new CaseError("NOT_FOUND", "Case not found.");
  return c;
}

async function conflict(id: string): Promise<never> {
  const latest = await getCase(id);
  const lastActor = latest.events[0]?.actorName;
  throw new CaseError(
    "CONFLICT",
    `This case was changed${lastActor ? ` by ${lastActor}` : ""} after you opened it. Review the latest version and try again.`,
    latest,
  );
}

export async function transitionCase(
  id: string,
  p: { to: Stage; note?: string | null; expectedVersion: number; actorId: string },
) {
  await assertExpert(p.actorId);
  if (!STAGES.includes(p.to)) throw new CaseError("VALIDATION", "Unknown stage.");
  const c = await currentOrThrow(id);
  if (c.version !== p.expectedVersion) return conflict(id);

  const check = checkTransition(c.stage, p.to, p.note);
  if (!check.ok) throw new CaseError("INVALID_TRANSITION", check.message, { code: check.code });
  const [rs, docRows] = await Promise.all([reasonsFor([id]), docRowsFor(id)]);
  const pending = docProgress(checklistFor(rs.get(id) ?? [], docRows)).pending;
  const blocked = docsBlock(p.to, pending);
  if (blocked) throw new CaseError("INVALID_TRANSITION", blocked, { code: "DOCS_PENDING", pending });

  await db().transaction(async (tx) => {
    const updated = await tx
      .update(cases)
      .set({
        stage: p.to, version: sql`${cases.version} + 1`, updatedAt: sql`now()`, stageChangedAt: sql`now()`,
      })
      .where(and(eq(cases.id, id), eq(cases.version, p.expectedVersion)))
      .returning({ id: cases.id });
    if (!updated.length) throw new CaseError("CONFLICT", "stale");
    await tx.insert(caseEvents).values({
      caseId: id, actorId: p.actorId, type: check.reopen ? "reopened" : "stage_changed",
      fromStage: c.stage, toStage: p.to, message: p.note?.trim() || null,
    });
  }).catch(async (e) => {
    if (e instanceof CaseError && e.code === "CONFLICT") return conflict(id);
    throw e;
  });
  return getCase(id);
}

export async function updateCase(
  id: string,
  p: { notes?: string; assignedExpertId?: string | null; expectedVersion: number; actorId: string },
) {
  await assertExpert(p.actorId);
  if (p.assignedExpertId) await assertExpert(p.assignedExpertId);
  const c = await currentOrThrow(id);
  if (c.version !== p.expectedVersion) return conflict(id);

  const set: Partial<typeof cases.$inferInsert> = {};
  const events: (typeof caseEvents.$inferInsert)[] = [];
  if (p.notes !== undefined && p.notes !== c.notes) {
    set.notes = p.notes;
    events.push({ caseId: id, actorId: p.actorId, type: "note_updated", message: "Notes updated" });
  }
  if (p.assignedExpertId !== undefined && (p.assignedExpertId || null) !== c.assignedExpertId) {
    set.assignedExpertId = p.assignedExpertId || null;
    const [e] = p.assignedExpertId
      ? await db().select({ name: experts.name }).from(experts).where(eq(experts.id, p.assignedExpertId))
      : [];
    events.push({ caseId: id, actorId: p.actorId, type: "assigned", message: e ? `Assigned to ${e.name}` : "Unassigned" });
  }
  if (!events.length) return getCase(id);

  await db().transaction(async (tx) => {
    const updated = await tx
      .update(cases)
      .set({ ...set, version: sql`${cases.version} + 1`, updatedAt: sql`now()` })
      .where(and(eq(cases.id, id), eq(cases.version, p.expectedVersion)))
      .returning({ id: cases.id });
    if (!updated.length) throw new CaseError("CONFLICT", "stale");
    await tx.insert(caseEvents).values(events);
  }).catch(async (e) => {
    if (e instanceof CaseError && e.code === "CONFLICT") return conflict(id);
    throw e;
  });
  return getCase(id);
}

// ───────────────────────────── documents ─────────────────────────────
export type DocumentAction =
  | { action: "set"; key: string; status: DocStatus }
  | { action: "add"; name: string }
  | { action: "remove"; key: string };

/**
 * Changes one checklist item. Doesn't bump the case version: ticking a document shouldn't make a
 * colleague's unsaved notes edit conflict. Each change is logged in the case history.
 */
export async function updateDocument(id: string, input: DocumentAction & { actorId: string }) {
  await assertExpert(input.actorId);
  const c = await currentOrThrow(id);
  const [rs, docRows] = await Promise.all([reasonsFor([id]), docRowsFor(id)]);
  const items = checklistFor(rs.get(id) ?? [], docRows);

  let message: string;
  await db().transaction(async (tx) => {
    if (input.action === "add") {
      // Masked like every other free text: numbers such as an Aadhaar or account number never get stored.
      const name = maskPii(input.name).text.replace(/\s+/g, " ").trim().slice(0, 120);
      if (name.length < 2) throw new CaseError("VALIDATION", "Name the document.");
      if (items.some((i) => !i.removed && i.name.toLowerCase() === name.toLowerCase())) {
        throw new CaseError("VALIDATION", "That document is already on the checklist.");
      }
      if (items.filter((i) => i.custom).length >= 20) throw new CaseError("VALIDATION", "Up to 20 added documents per case.");
      await tx.insert(caseDocuments).values({
        caseId: id, key: `custom:${crypto.randomUUID()}`, name, custom: true, status: "pending", updatedBy: input.actorId,
      });
      message = `Document added: ${name}`;
    } else {
      const item = items.find((i) => i.key === input.key);
      if (!item) throw new CaseError("NOT_FOUND", "That document isn't on this case's checklist. Reload the page.");
      if (input.action === "remove") {
        if (!item.custom) throw new CaseError("VALIDATION", "Documents from the knowledge base can't be removed. Mark it not needed instead.");
        await tx.delete(caseDocuments).where(and(eq(caseDocuments.caseId, id), eq(caseDocuments.key, item.key)));
        message = `Document removed: ${item.name}`;
      } else {
        if (item.status === input.status) return;
        await tx
          .insert(caseDocuments)
          .values({ caseId: id, key: item.key, name: item.name, custom: item.custom, status: input.status, updatedBy: input.actorId })
          .onConflictDoUpdate({
            target: [caseDocuments.caseId, caseDocuments.key],
            set: { status: input.status, updatedBy: input.actorId, updatedAt: sql`now()` },
          });
        message = `${item.name}: ${input.status === "received" ? "received" : input.status === "not_needed" ? "not needed" : "back to pending"}`;
      }
    }
    await tx.update(cases).set({ updatedAt: sql`now()` }).where(eq(cases.id, c.id));
    await tx.insert(caseEvents).values({ caseId: id, actorId: input.actorId, type: "document_updated", message });
  });
  return getCase(id);
}

// ───────────────────────────── dashboard ─────────────────────────────
export async function dashboardStats() {
  const [byStage, byReason, totals] = await Promise.all([
    db().select({ stage: cases.stage, count: sql<number>`count(*)::int` }).from(cases).groupBy(cases.stage),
    db()
      .select({ reasonId: caseReasons.reasonId, count: sql<number>`count(*)::int` })
      .from(caseReasons)
      .groupBy(caseReasons.reasonId)
      .orderBy(desc(sql`count(*)`))
      .limit(10),
    db()
      .select({
        total: sql<number>`count(*)::int`,
        open: sql<number>`count(*) filter (where ${cases.stage} <> 'SETTLED')::int`,
        unassigned: sql<number>`count(*) filter (where ${cases.assignedExpertId} is null and ${cases.stage} <> 'SETTLED')::int`,
        stale: sql<number>`count(*) filter (where ${cases.stage} <> 'SETTLED' and ${cases.stageChangedAt} < now() - interval '14 days')::int`,
        settled30: sql<number>`count(*) filter (where ${cases.stage} = 'SETTLED' and ${cases.stageChangedAt} > now() - interval '30 days')::int`,
      })
      .from(cases),
  ]);
  const stageCounts = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>;
  for (const r of byStage) stageCounts[r.stage] = r.count;
  return { stageCounts, topReasons: byReason, totals: totals[0] };
}
