CREATE TYPE "public"."claim_type" AS ENUM('FORM_19', 'FORM_31', 'FORM_10C', 'FORM_10D', 'FORM_13', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('created', 'stage_changed', 'reopened', 'note_updated', 'assigned');--> statement-breakpoint
CREATE TYPE "public"."stage" AS ENUM('REJECTED', 'DOCS_PENDING', 'READY_TO_REFILE', 'REFILED', 'SETTLED', 'ESCALATED');--> statement-breakpoint
CREATE TABLE "case_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" uuid NOT NULL,
	"actor_id" text,
	"type" "event_type" NOT NULL,
	"from_stage" "stage",
	"to_stage" "stage",
	"message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "case_reasons" (
	"case_id" uuid NOT NULL,
	"reason_id" text NOT NULL,
	"confidence" text NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "case_reasons_case_id_reason_id_pk" PRIMARY KEY("case_id","reason_id")
);
--> statement-breakpoint
CREATE TABLE "cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" serial NOT NULL,
	"member_name_masked" text NOT NULL,
	"uan_masked" text NOT NULL,
	"uan_hash" text NOT NULL,
	"claim_type" "claim_type" NOT NULL,
	"rejection_text" text NOT NULL,
	"rejection_hash" text NOT NULL,
	"classification" jsonb NOT NULL,
	"stage" "stage" DEFAULT 'REJECTED' NOT NULL,
	"assigned_expert_id" text,
	"notes" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"stage_changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cases_number_unique" UNIQUE("number")
);
--> statement-breakpoint
CREATE TABLE "experts" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"initials" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "case_events" ADD CONSTRAINT "case_events_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_events" ADD CONSTRAINT "case_events_actor_id_experts_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."experts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_reasons" ADD CONSTRAINT "case_reasons_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_assigned_expert_id_experts_id_fk" FOREIGN KEY ("assigned_expert_id") REFERENCES "public"."experts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "case_events_case_idx" ON "case_events" USING btree ("case_id","created_at");--> statement-breakpoint
CREATE INDEX "case_reasons_reason_idx" ON "case_reasons" USING btree ("reason_id");--> statement-breakpoint
CREATE INDEX "cases_stage_idx" ON "cases" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "cases_dup_idx" ON "cases" USING btree ("uan_hash","rejection_hash");--> statement-breakpoint
CREATE INDEX "cases_updated_idx" ON "cases" USING btree ("updated_at");