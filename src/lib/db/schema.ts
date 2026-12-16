import { sql } from "drizzle-orm";
import {
  boolean, index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { CLAIM_TYPES, STAGES } from "@/lib/cases/stages";

export const stageEnum = pgEnum("stage", STAGES);
export const claimTypeEnum = pgEnum("claim_type", CLAIM_TYPES);
export const eventTypeEnum = pgEnum("event_type", [
  "created", "stage_changed", "reopened", "note_updated", "assigned", "document_updated",
]);

export const experts = pgTable("experts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  initials: text("initials").notNull(),
});

export const cases = pgTable(
  "cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Human-friendly number, shown as R2R-<number>. */
    number: serial("number").notNull().unique(),
    /** PII is stored masked only. Raw name / UAN never reach the database. */
    memberNameMasked: text("member_name_masked").notNull(),
    uanMasked: text("uan_masked").notNull(),
    /** HMAC of the normalised UAN: duplicate detection without storing the UAN. */
    uanHash: text("uan_hash").notNull(),
    claimType: claimTypeEnum("claim_type").notNull(),
    /** Cleaned, PII-masked rejection text. */
    rejectionText: text("rejection_text").notNull(),
    /** Hash of the normalised rejection text, for duplicate detection. */
    rejectionHash: text("rejection_hash").notNull(),
    /** Classifier snapshot at creation: status, method, ai status. */
    classification: jsonb("classification").$type<{ status: string; method: string; ai: string }>().notNull(),
    stage: stageEnum("stage").notNull().default("REJECTED"),
    assignedExpertId: text("assigned_expert_id").references(() => experts.id, { onDelete: "set null" }),
    notes: text("notes").notNull().default(""),
    /** Optimistic-locking version; bumped on every write. */
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    stageChangedAt: timestamp("stage_changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("cases_stage_idx").on(t.stage),
    index("cases_dup_idx").on(t.uanHash, t.rejectionHash),
    index("cases_updated_idx").on(t.updatedAt),
  ],
);

export const caseReasons = pgTable(
  "case_reasons",
  {
    caseId: uuid("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    reasonId: text("reason_id").notNull(),
    confidence: text("confidence").notNull(),
    source: text("source").notNull(),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.reasonId] }), index("case_reasons_reason_idx").on(t.reasonId)],
);

export const caseEvents = pgTable(
  "case_events",
  {
    id: serial("id").primaryKey(),
    caseId: uuid("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => experts.id, { onDelete: "set null" }),
    type: eventTypeEnum("type").notNull(),
    fromStage: stageEnum("from_stage"),
    toStage: stageEnum("to_stage"),
    message: text("message"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().default(sql`now()`),
  },
  (t) => [index("case_events_case_idx").on(t.caseId, t.createdAt)],
);

/**
 * Document checklist changes per case. The checklist itself comes from the case's reasons in the KB;
 * a row exists only once an expert changes an item's status or adds a custom item.
 */
export const caseDocuments = pgTable(
  "case_documents",
  {
    caseId: uuid("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    /** "kb:<slug of name>" for KB items, "custom:<uuid>" for items an expert added. */
    key: text("key").notNull(),
    name: text("name").notNull(),
    custom: boolean("custom").notNull().default(false),
    /** pending | received | not_needed */
    status: text("status").notNull(),
    updatedBy: text("updated_by").references(() => experts.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.key] })],
);

/** Fixed-window request counters for rate limiting. `key` holds a hashed client id, never a raw IP. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] }), index("rate_limits_window_idx").on(t.windowStart)],
);

/**
 * Expert verdicts on decoder results ("Was this right?"). The remark is stored cleaned and PII-masked,
 * exactly as the decoder showed it. One row per expert per remark; answering again updates it.
 */
export const classificationFeedback = pgTable(
  "classification_feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    textHash: text("text_hash").notNull(),
    remarkText: text("remark_text").notNull(),
    /** Decoder output at the time: status, method and the reasons it reported. */
    predictedStatus: text("predicted_status").notNull(),
    method: text("method").notNull(),
    predicted: jsonb("predicted").$type<{ id: string; confidence: string; source: string }[]>().notNull(),
    /** What the expert says is right. Empty = not a known reason. */
    correctReasonIds: jsonb("correct_reason_ids").$type<string[]>().notNull(),
    /** Derived on save: correct | partly | wrong | missed. */
    verdict: text("verdict").notNull(),
    note: text("note").notNull().default(""),
    actorId: text("actor_id").references(() => experts.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("feedback_text_actor_uq").on(t.textHash, t.actorId),
    index("feedback_created_idx").on(t.createdAt),
  ],
);

/**
 * Expert sign-off on knowledge-base fix steps. A sign-off is tied to a hash of the step's content,
 * so editing a step's text, actor, verification or sources in the KB voids it automatically.
 * One row per expert per step version; deciding again updates it.
 */
export const stepSignoffs = pgTable(
  "step_signoffs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reasonId: text("reason_id").notNull(),
    /** Position when signed. Used only to spot steps that changed after sign-off. */
    stepIndex: integer("step_index").notNull(),
    stepHash: text("step_hash").notNull(),
    /** The step text as the expert saw it. */
    stepText: text("step_text").notNull(),
    /** approved | flagged */
    decision: text("decision").notNull(),
    note: text("note").notNull().default(""),
    actorId: text("actor_id").notNull().references(() => experts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("signoff_step_actor_uq").on(t.stepHash, t.actorId),
    index("signoff_reason_idx").on(t.reasonId),
  ],
);
