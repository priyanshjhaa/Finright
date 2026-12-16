CREATE TABLE "classification_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"text_hash" text NOT NULL,
	"remark_text" text NOT NULL,
	"predicted_status" text NOT NULL,
	"method" text NOT NULL,
	"predicted" jsonb NOT NULL,
	"correct_reason_ids" jsonb NOT NULL,
	"verdict" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"actor_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "classification_feedback" ADD CONSTRAINT "classification_feedback_actor_id_experts_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."experts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "feedback_text_actor_uq" ON "classification_feedback" USING btree ("text_hash","actor_id");--> statement-breakpoint
CREATE INDEX "feedback_created_idx" ON "classification_feedback" USING btree ("created_at");