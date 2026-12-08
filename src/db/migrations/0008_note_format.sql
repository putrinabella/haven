-- Notes: formatted bodies (bold, italic, underline, highlight, lists). Existing notes stay "plain",
-- so a password with ** or == in it is still shown exactly as typed.
CREATE TYPE "public"."life_note_format" AS ENUM('plain', 'rich');--> statement-breakpoint
ALTER TABLE "life_notes" ADD COLUMN "format" "life_note_format" DEFAULT 'plain' NOT NULL;