import { sql } from "drizzle-orm";
import {
  index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp, uuid,
} from "drizzle-orm/pg-core";
import { CLAIM_TYPES, STAGES } from "@/lib/cases/stages";

export const stageEnum = pgEnum("stage", STAGES);
export const claimTypeEnum = pgEnum("claim_type", CLAIM_TYPES);
export const eventTypeEnum = pgEnum("event_type", [
  "created", "stage_changed", "reopened", "note_updated", "assigned",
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
