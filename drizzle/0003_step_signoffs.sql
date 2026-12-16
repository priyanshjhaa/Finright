CREATE TABLE "step_signoffs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reason_id" text NOT NULL,
	"step_index" integer NOT NULL,
	"step_hash" text NOT NULL,
	"step_text" text NOT NULL,
	"decision" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"actor_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "step_signoffs" ADD CONSTRAINT "step_signoffs_actor_id_experts_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."experts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "signoff_step_actor_uq" ON "step_signoffs" USING btree ("step_hash","actor_id");--> statement-breakpoint
CREATE INDEX "signoff_reason_idx" ON "step_signoffs" USING btree ("reason_id");