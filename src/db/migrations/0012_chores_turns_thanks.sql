-- Chores: "either of us" chores without turns, and thank-you on a done chore.
ALTER TABLE "life_chore_completions" ADD COLUMN "thanked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "life_chore_completions" ADD COLUMN "thanked_by" text;--> statement-breakpoint
ALTER TABLE "life_chores" ADD COLUMN "take_turns" boolean DEFAULT true NOT NULL;