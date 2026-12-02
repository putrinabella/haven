CREATE TABLE "finance_recurring" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(120) NOT NULL,
	"account_id" uuid NOT NULL,
	"pocket_id" uuid,
	"category_id" uuid NOT NULL,
	"type" "finance_category_type" NOT NULL,
	"scope" "finance_transaction_scope" DEFAULT 'household' NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"description" text,
	"day_of_month" smallint NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "finance_recurring_amount_positive" CHECK ("finance_recurring"."amount" > 0),
	CONSTRAINT "finance_recurring_day_range" CHECK ("finance_recurring"."day_of_month" between 1 and 31)
);
--> statement-breakpoint
ALTER TABLE "finance_categories" ADD COLUMN "monthly_budget" numeric(15, 2);--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD COLUMN "recurring_id" uuid;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD COLUMN "recurring_month" varchar(7);--> statement-breakpoint
ALTER TABLE "finance_recurring" ADD CONSTRAINT "finance_recurring_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_recurring" ADD CONSTRAINT "finance_recurring_account_id_finance_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_recurring" ADD CONSTRAINT "finance_recurring_pocket_id_finance_pockets_id_fk" FOREIGN KEY ("pocket_id") REFERENCES "public"."finance_pockets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_recurring" ADD CONSTRAINT "finance_recurring_category_id_finance_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."finance_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "finance_recurring_household_idx" ON "finance_recurring" USING btree ("household_id");--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_recurring_id_finance_recurring_id_fk" FOREIGN KEY ("recurring_id") REFERENCES "public"."finance_recurring"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "finance_tx_recurring_month_uq" ON "finance_transactions" USING btree ("recurring_id","recurring_month") WHERE "finance_transactions"."recurring_id" IS NOT NULL;