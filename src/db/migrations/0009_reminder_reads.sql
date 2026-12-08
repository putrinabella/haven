-- Bell reminders: what each member has read or cleared, so the badge counts only new ones.
CREATE TABLE "reminder_reads" (
	"household_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"key" varchar(200) NOT NULL,
	"dismissed" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reminder_reads_household_id_user_id_key_pk" PRIMARY KEY("household_id","user_id","key")
);
--> statement-breakpoint
ALTER TABLE "reminder_reads" ADD CONSTRAINT "reminder_reads_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;