CREATE TYPE "public"."household_role" AS ENUM('owner', 'admin', 'member');--> statement-breakpoint
CREATE TYPE "public"."style_pack" AS ENUM('minimal', 'brutal', 'glass', 'swiss');--> statement-breakpoint
CREATE TYPE "public"."theme_preference" AS ENUM('system', 'light', 'dark');--> statement-breakpoint
CREATE TYPE "public"."asset_category" AS ENUM('electronics', 'kitchen', 'gadget', 'furniture', 'vehicle', 'other');--> statement-breakpoint
CREATE TYPE "public"."asset_service_kind" AS ENUM('routine', 'repair', 'part_replacement', 'cleaning', 'other');--> statement-breakpoint
CREATE TYPE "public"."beauty_priority" AS ENUM('restock_soon', 'high', 'want');--> statement-breakpoint
CREATE TYPE "public"."beauty_store_kind" AS ENUM('official_online', 'beauty_retailer', 'local_drugstore', 'marketplace', 'other');--> statement-breakpoint
CREATE TYPE "public"."cycle_flow" AS ENUM('spotting', 'light', 'medium', 'heavy');--> statement-breakpoint
CREATE TYPE "public"."cycle_goal" AS ENUM('conceive', 'avoid', 'track');--> statement-breakpoint
CREATE TYPE "public"."cycle_mood" AS ENUM('happy', 'calm', 'sensitive', 'irritable', 'sad', 'anxious');--> statement-breakpoint
CREATE TYPE "public"."cycle_partner_access" AS ENUM('guide_only', 'full');--> statement-breakpoint
CREATE TYPE "public"."cycle_protection" AS ENUM('not_recorded', 'protected', 'unprotected');--> statement-breakpoint
CREATE TYPE "public"."finance_account_type" AS ENUM('cash', 'bank', 'ewallet', 'credit_card', 'investment');--> statement-breakpoint
CREATE TYPE "public"."finance_category_type" AS ENUM('income', 'expense');--> statement-breakpoint
CREATE TYPE "public"."finance_income_kind" AS ENUM('salary', 'allowance', 'bonus', 'other');--> statement-breakpoint
CREATE TYPE "public"."finance_transaction_scope" AS ENUM('household', 'personal');--> statement-breakpoint
CREATE TYPE "public"."finance_transaction_status" AS ENUM('pending', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."food_difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TYPE "public"."food_log_kind" AS ENUM('meal', 'drink', 'dessert', 'snack', 'home_cooked');--> statement-breakpoint
CREATE TYPE "public"."food_meal_slot" AS ENUM('breakfast', 'lunch', 'dinner');--> statement-breakpoint
CREATE TYPE "public"."food_pantry_category" AS ENUM('staples', 'protein', 'produce', 'seasoning', 'dairy', 'frozen', 'snacks', 'other');--> statement-breakpoint
CREATE TYPE "public"."food_place_status" AS ENUM('want_to_visit', 'visited');--> statement-breakpoint
CREATE TYPE "public"."life_buy_category" AS ENUM('groceries', 'household', 'restock', 'other');--> statement-breakpoint
CREATE TYPE "public"."life_event_category" AS ENUM('money', 'bills', 'date', 'health', 'home', 'family', 'anniversary', 'other');--> statement-breakpoint
CREATE TYPE "public"."life_note_tone" AS ENUM('sage', 'gold', 'rain', 'clay');--> statement-breakpoint
CREATE TYPE "public"."life_task_priority" AS ENUM('high', 'medium', 'low');--> statement-breakpoint
CREATE TABLE "activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"actor_id" text NOT NULL,
	"kind" varchar(60) NOT NULL,
	"title" varchar(200) NOT NULL,
	"icon_slug" varchar(40),
	"entity_type" varchar(40),
	"entity_id" uuid,
	"visible_to" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "household_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"invite_token_hash" text NOT NULL,
	"role" "household_role" DEFAULT 'member' NOT NULL,
	"invited_by" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_by" text,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "household_invites_invite_token_hash_unique" UNIQUE("invite_token_hash")
);
--> statement-breakpoint
CREATE TABLE "household_members" (
	"household_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" "household_role" DEFAULT 'member' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "household_members_household_id_user_id_pk" PRIMARY KEY("household_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "households" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"name" text NOT NULL,
	"created_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"display_name" varchar(120) NOT NULL,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"theme" "theme_preference" DEFAULT 'system' NOT NULL,
	"style_pack" "style_pack" DEFAULT 'minimal' NOT NULL,
	"accent_theme" varchar(20) DEFAULT 'sage' NOT NULL,
	"language" varchar(10) DEFAULT 'en' NOT NULL,
	"date_format" varchar(30),
	"notifications_enabled" boolean DEFAULT true NOT NULL,
	"reminders" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "asset_services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"asset_id" uuid NOT NULL,
	"kind" "asset_service_kind" DEFAULT 'routine' NOT NULL,
	"serviced_on" date NOT NULL,
	"cost" numeric(15, 2),
	"provider" varchar(120),
	"note" text,
	"transaction_id" uuid,
	CONSTRAINT "asset_services_cost_nonneg" CHECK ("asset_services"."cost" IS NULL OR "asset_services"."cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"code_number" integer NOT NULL,
	"name" varchar(120) NOT NULL,
	"brand_model" varchar(120),
	"category" "asset_category" DEFAULT 'other' NOT NULL,
	"location" varchar(80),
	"purchased_on" date NOT NULL,
	"price" numeric(15, 2),
	"store" varchar(120),
	"warranty_months" integer,
	"serial_number" varchar(80),
	"service_interval_months" integer,
	"note" text,
	"photo_url" text,
	CONSTRAINT "assets_price_nonneg" CHECK ("assets"."price" IS NULL OR "assets"."price" >= 0),
	CONSTRAINT "assets_warranty_range" CHECK ("assets"."warranty_months" IS NULL OR "assets"."warranty_months" BETWEEN 0 AND 240),
	CONSTRAINT "assets_service_range" CHECK ("assets"."service_interval_months" IS NULL OR "assets"."service_interval_months" BETWEEN 0 AND 120)
);
--> statement-breakpoint
CREATE TABLE "beauty_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(60) NOT NULL,
	"icon_slug" varchar(40),
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "beauty_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"brand" varchar(80) NOT NULL,
	"name" varchar(120) NOT NULL,
	"category_id" uuid,
	"quantity" integer DEFAULT 1 NOT NULL,
	"remaining_percent" integer DEFAULT 100 NOT NULL,
	"is_backup" boolean DEFAULT false NOT NULL,
	"opened_on" date,
	"pao_months" integer,
	"expires_on" date,
	"price" numeric(15, 2),
	"store_id" uuid,
	"note" text,
	CONSTRAINT "beauty_products_quantity_nonneg" CHECK ("beauty_products"."quantity" >= 0),
	CONSTRAINT "beauty_products_remaining_range" CHECK ("beauty_products"."remaining_percent" BETWEEN 0 AND 100),
	CONSTRAINT "beauty_products_pao_range" CHECK ("beauty_products"."pao_months" IS NULL OR "beauty_products"."pao_months" BETWEEN 1 AND 60)
);
--> statement-breakpoint
CREATE TABLE "beauty_stores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(80) NOT NULL,
	"kind" "beauty_store_kind" DEFAULT 'other' NOT NULL,
	"platform" varchar(120),
	"note" text
);
--> statement-breakpoint
CREATE TABLE "beauty_wishlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"brand" varchar(80) NOT NULL,
	"name" varchar(120) NOT NULL,
	"category_id" uuid,
	"priority" "beauty_priority" DEFAULT 'want' NOT NULL,
	"estimated_price" numeric(15, 2),
	"store_id" uuid,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "cycle_care_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"cycle_key" date NOT NULL,
	"item" varchar(40) NOT NULL,
	"checked_by" text NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cycle_day_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"profile_id" uuid NOT NULL,
	"logged_on" date NOT NULL,
	"flow" "cycle_flow",
	"mood" "cycle_mood",
	"symptoms" text[] DEFAULT '{}'::text[] NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "cycle_intimacy_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"profile_id" uuid NOT NULL,
	"occurred_on" date NOT NULL,
	"protection" "cycle_protection" DEFAULT 'not_recorded' NOT NULL,
	"note" varchar(300)
);
--> statement-breakpoint
CREATE TABLE "cycle_periods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"profile_id" uuid NOT NULL,
	"started_on" date NOT NULL,
	"ended_on" date,
	"note" text,
	CONSTRAINT "cycle_periods_end_after_start" CHECK ("cycle_periods"."ended_on" IS NULL OR "cycle_periods"."ended_on" >= "cycle_periods"."started_on")
);
--> statement-breakpoint
CREATE TABLE "cycle_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"subject_user_id" text NOT NULL,
	"cycle_length" integer DEFAULT 28 NOT NULL,
	"period_length" integer DEFAULT 5 NOT NULL,
	"luteal_length" integer DEFAULT 14 NOT NULL,
	"heads_up_days" integer DEFAULT 3 NOT NULL,
	"goal" "cycle_goal" DEFAULT 'track' NOT NULL,
	"partner_access" "cycle_partner_access" DEFAULT 'guide_only' NOT NULL,
	"heads_up_sent_for" date,
	CONSTRAINT "cycle_profiles_cycle_length" CHECK ("cycle_profiles"."cycle_length" BETWEEN 21 AND 45),
	CONSTRAINT "cycle_profiles_period_length" CHECK ("cycle_profiles"."period_length" BETWEEN 2 AND 10),
	CONSTRAINT "cycle_profiles_luteal_length" CHECK ("cycle_profiles"."luteal_length" BETWEEN 10 AND 16),
	CONSTRAINT "cycle_profiles_heads_up" CHECK ("cycle_profiles"."heads_up_days" BETWEEN 1 AND 7)
);
--> statement-breakpoint
CREATE TABLE "finance_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(80) NOT NULL,
	"type" "finance_account_type" NOT NULL,
	"opening_balance" numeric(15, 2) DEFAULT '0' NOT NULL,
	"currency" char(3) DEFAULT 'IDR' NOT NULL,
	"color" varchar(7),
	"icon_slug" varchar(40),
	"is_archived" boolean DEFAULT false NOT NULL,
	"owner_user_id" text,
	"is_private" boolean DEFAULT false NOT NULL,
	CONSTRAINT "finance_accounts_private_has_owner" CHECK (NOT "finance_accounts"."is_private" OR "finance_accounts"."owner_user_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "finance_bill_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"bill_id" uuid NOT NULL,
	"period" char(7) NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"paid_on" date NOT NULL,
	"transaction_id" uuid,
	CONSTRAINT "finance_bill_payments_amount_positive" CHECK ("finance_bill_payments"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "finance_bills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(80) NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"day_of_month" integer NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"responsible_user_id" text,
	"pocket_id" uuid,
	"category_id" uuid,
	"account_id" uuid,
	"icon_slug" varchar(40),
	"note" text,
	CONSTRAINT "finance_bills_amount_positive" CHECK ("finance_bills"."amount" > 0),
	CONSTRAINT "finance_bills_day_range" CHECK ("finance_bills"."day_of_month" BETWEEN 1 AND 31),
	CONSTRAINT "finance_bills_end_after_start" CHECK ("finance_bills"."ends_on" IS NULL OR "finance_bills"."ends_on" >= "finance_bills"."starts_on")
);
--> statement-breakpoint
CREATE TABLE "finance_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"parent_id" uuid,
	"name" varchar(80) NOT NULL,
	"type" "finance_category_type" NOT NULL,
	"color" varchar(7),
	"icon_slug" varchar(40)
);
--> statement-breakpoint
CREATE TABLE "finance_goal_contributions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"goal_id" uuid NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"note" text,
	"contributed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "finance_goal_contrib_nonzero" CHECK ("finance_goal_contributions"."amount" <> 0)
);
--> statement-breakpoint
CREATE TABLE "finance_goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" text,
	"target_amount" numeric(15, 2) NOT NULL,
	"target_date" date,
	"color" varchar(7),
	"icon_slug" varchar(40),
	"account_id" uuid,
	CONSTRAINT "finance_goals_target_positive" CHECK ("finance_goals"."target_amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "finance_income_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(80) NOT NULL,
	"kind" "finance_income_kind" DEFAULT 'salary' NOT NULL,
	"receiver_user_id" text NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"day_of_month" integer NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"account_id" uuid NOT NULL,
	"from_account_id" uuid,
	"category_id" uuid,
	"save_percent" integer,
	"is_private" boolean DEFAULT false NOT NULL,
	"note" text,
	CONSTRAINT "finance_income_plans_amount_positive" CHECK ("finance_income_plans"."amount" > 0),
	CONSTRAINT "finance_income_plans_day_range" CHECK ("finance_income_plans"."day_of_month" BETWEEN 1 AND 31),
	CONSTRAINT "finance_income_plans_save_range" CHECK ("finance_income_plans"."save_percent" IS NULL OR "finance_income_plans"."save_percent" BETWEEN 0 AND 100),
	CONSTRAINT "finance_income_plans_source" CHECK ("finance_income_plans"."from_account_id" IS NOT NULL OR "finance_income_plans"."category_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "finance_income_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"plan_id" uuid NOT NULL,
	"period" char(7) NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"received_on" date NOT NULL,
	"transaction_id" uuid,
	"transfer_id" uuid,
	CONSTRAINT "finance_income_receipts_amount_positive" CHECK ("finance_income_receipts"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "finance_pockets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(80) NOT NULL,
	"monthly_budget" numeric(15, 2),
	"color" varchar(7),
	"icon_slug" varchar(40),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"owner_user_id" text,
	"is_private" boolean DEFAULT false NOT NULL,
	CONSTRAINT "finance_pockets_budget_nonneg" CHECK ("finance_pockets"."monthly_budget" IS NULL OR "finance_pockets"."monthly_budget" >= 0),
	CONSTRAINT "finance_pockets_private_has_owner" CHECK (NOT "finance_pockets"."is_private" OR "finance_pockets"."owner_user_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "finance_tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(40) NOT NULL,
	"color" varchar(7)
);
--> statement-breakpoint
CREATE TABLE "finance_transaction_tags" (
	"transaction_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "finance_transaction_tags_transaction_id_tag_id_pk" PRIMARY KEY("transaction_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "finance_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"account_id" uuid NOT NULL,
	"pocket_id" uuid,
	"category_id" uuid NOT NULL,
	"type" "finance_category_type" NOT NULL,
	"status" "finance_transaction_status" DEFAULT 'completed' NOT NULL,
	"scope" "finance_transaction_scope" DEFAULT 'household' NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"description" text,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "finance_tx_amount_positive" CHECK ("finance_transactions"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "finance_transfers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"from_account_id" uuid NOT NULL,
	"to_account_id" uuid NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"description" text,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "finance_transfers_amount_positive" CHECK ("finance_transfers"."amount" > 0),
	CONSTRAINT "finance_transfers_distinct_accounts" CHECK ("finance_transfers"."from_account_id" <> "finance_transfers"."to_account_id")
);
--> statement-breakpoint
CREATE TABLE "food_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"dish_name" varchar(160) NOT NULL,
	"place_name" varchar(120),
	"place_id" uuid,
	"kind" "food_log_kind" DEFAULT 'meal' NOT NULL,
	"eaten_on" date NOT NULL,
	"price" numeric(15, 2),
	"rating" integer,
	"price_level" integer,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"photo_url" text,
	"note" text,
	CONSTRAINT "food_logs_price_level_range" CHECK ("food_logs"."price_level" IS NULL OR "food_logs"."price_level" BETWEEN 1 AND 3),
	CONSTRAINT "food_logs_rating_range" CHECK ("food_logs"."rating" IS NULL OR "food_logs"."rating" BETWEEN 1 AND 5),
	CONSTRAINT "food_logs_price_nonneg" CHECK ("food_logs"."price" IS NULL OR "food_logs"."price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "food_meal_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"planned_on" date NOT NULL,
	"slot" "food_meal_slot" DEFAULT 'dinner' NOT NULL,
	"recipe_id" uuid,
	"note" varchar(200),
	CONSTRAINT "food_meal_plans_has_content" CHECK ("food_meal_plans"."recipe_id" IS NOT NULL OR "food_meal_plans"."note" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "food_pantry_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(120) NOT NULL,
	"quantity" varchar(40),
	"category" "food_pantry_category" DEFAULT 'other' NOT NULL,
	"expires_on" date,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "food_places" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(120) NOT NULL,
	"cuisine" varchar(60),
	"area" varchar(80),
	"must_try" text,
	"status" "food_place_status" DEFAULT 'want_to_visit' NOT NULL,
	"visited_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "food_recipe_ingredients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipe_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" varchar(120) NOT NULL,
	"quantity" varchar(60)
);
--> statement-breakpoint
CREATE TABLE "food_recipes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(120) NOT NULL,
	"prep_minutes" integer,
	"difficulty" "food_difficulty" DEFAULT 'easy' NOT NULL,
	"instructions" text
);
--> statement-breakpoint
CREATE TABLE "life_buy_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(120) NOT NULL,
	"category" "life_buy_category" DEFAULT 'groceries' NOT NULL,
	"quantity" varchar(40),
	"estimated_price" numeric(15, 2),
	"checked_at" timestamp with time zone,
	"checked_by" text,
	CONSTRAINT "life_buy_price_nonneg" CHECK ("life_buy_items"."estimated_price" IS NULL OR "life_buy_items"."estimated_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "life_chore_completions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"chore_id" uuid NOT NULL,
	"done_by" text NOT NULL,
	"done_on" date NOT NULL,
	"points" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "life_chores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(80) NOT NULL,
	"points" integer DEFAULT 2 NOT NULL,
	"every_days" integer DEFAULT 7 NOT NULL,
	"turn_user_id" text,
	"icon_slug" varchar(40),
	CONSTRAINT "life_chores_points_range" CHECK ("life_chores"."points" BETWEEN 1 AND 3),
	CONSTRAINT "life_chores_every_range" CHECK ("life_chores"."every_days" BETWEEN 1 AND 365)
);
--> statement-breakpoint
CREATE TABLE "life_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"title" varchar(200) NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"is_all_day" boolean DEFAULT false NOT NULL,
	"category" "life_event_category" DEFAULT 'other' NOT NULL,
	"repeats_yearly" boolean DEFAULT false NOT NULL,
	"location" varchar(160),
	"note" text,
	CONSTRAINT "life_events_end_after_start" CHECK ("life_events"."ends_at" IS NULL OR "life_events"."ends_at" >= "life_events"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "life_memories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"title" varchar(160) NOT NULL,
	"caption" text,
	"occurred_on" date NOT NULL,
	"location_name" varchar(160),
	"icon_slug" varchar(40),
	"cover_url" text
);
--> statement-breakpoint
CREATE TABLE "life_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"title" varchar(160) NOT NULL,
	"body" text NOT NULL,
	"tone" "life_note_tone" DEFAULT 'sage' NOT NULL,
	"icon_slug" varchar(40),
	"is_pinned" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "life_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"title" varchar(200) NOT NULL,
	"note" text,
	"assigned_to" text,
	"priority" "life_task_priority" DEFAULT 'medium' NOT NULL,
	"due_on" date,
	"completed_at" timestamp with time zone,
	"completed_by" text
);
--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "household_invites" ADD CONSTRAINT "household_invites_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "household_members" ADD CONSTRAINT "household_members_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_services" ADD CONSTRAINT "asset_services_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_services" ADD CONSTRAINT "asset_services_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_services" ADD CONSTRAINT "asset_services_transaction_id_finance_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."finance_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_categories" ADD CONSTRAINT "beauty_categories_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_products" ADD CONSTRAINT "beauty_products_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_products" ADD CONSTRAINT "beauty_products_category_id_beauty_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."beauty_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_products" ADD CONSTRAINT "beauty_products_store_id_beauty_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."beauty_stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_stores" ADD CONSTRAINT "beauty_stores_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_wishlist" ADD CONSTRAINT "beauty_wishlist_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_wishlist" ADD CONSTRAINT "beauty_wishlist_category_id_beauty_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."beauty_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_wishlist" ADD CONSTRAINT "beauty_wishlist_store_id_beauty_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."beauty_stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_care_checks" ADD CONSTRAINT "cycle_care_checks_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_care_checks" ADD CONSTRAINT "cycle_care_checks_profile_id_cycle_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."cycle_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_day_logs" ADD CONSTRAINT "cycle_day_logs_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_day_logs" ADD CONSTRAINT "cycle_day_logs_profile_id_cycle_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."cycle_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_intimacy_logs" ADD CONSTRAINT "cycle_intimacy_logs_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_intimacy_logs" ADD CONSTRAINT "cycle_intimacy_logs_profile_id_cycle_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."cycle_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_periods" ADD CONSTRAINT "cycle_periods_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_periods" ADD CONSTRAINT "cycle_periods_profile_id_cycle_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."cycle_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cycle_profiles" ADD CONSTRAINT "cycle_profiles_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_accounts" ADD CONSTRAINT "finance_accounts_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bill_payments" ADD CONSTRAINT "finance_bill_payments_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bill_payments" ADD CONSTRAINT "finance_bill_payments_bill_id_finance_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."finance_bills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bill_payments" ADD CONSTRAINT "finance_bill_payments_transaction_id_finance_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."finance_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bills" ADD CONSTRAINT "finance_bills_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bills" ADD CONSTRAINT "finance_bills_pocket_id_finance_pockets_id_fk" FOREIGN KEY ("pocket_id") REFERENCES "public"."finance_pockets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bills" ADD CONSTRAINT "finance_bills_category_id_finance_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."finance_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bills" ADD CONSTRAINT "finance_bills_account_id_finance_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_categories" ADD CONSTRAINT "finance_categories_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_categories" ADD CONSTRAINT "finance_categories_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."finance_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_goal_contributions" ADD CONSTRAINT "finance_goal_contributions_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_goal_contributions" ADD CONSTRAINT "finance_goal_contributions_goal_id_finance_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."finance_goals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_goals" ADD CONSTRAINT "finance_goals_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_goals" ADD CONSTRAINT "finance_goals_account_id_finance_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income_plans" ADD CONSTRAINT "finance_income_plans_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income_plans" ADD CONSTRAINT "finance_income_plans_account_id_finance_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income_plans" ADD CONSTRAINT "finance_income_plans_from_account_id_finance_accounts_id_fk" FOREIGN KEY ("from_account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income_plans" ADD CONSTRAINT "finance_income_plans_category_id_finance_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."finance_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income_receipts" ADD CONSTRAINT "finance_income_receipts_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income_receipts" ADD CONSTRAINT "finance_income_receipts_plan_id_finance_income_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."finance_income_plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income_receipts" ADD CONSTRAINT "finance_income_receipts_transaction_id_finance_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."finance_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income_receipts" ADD CONSTRAINT "finance_income_receipts_transfer_id_finance_transfers_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."finance_transfers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_pockets" ADD CONSTRAINT "finance_pockets_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_tags" ADD CONSTRAINT "finance_tags_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transaction_tags" ADD CONSTRAINT "finance_transaction_tags_transaction_id_finance_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."finance_transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transaction_tags" ADD CONSTRAINT "finance_transaction_tags_tag_id_finance_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."finance_tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_account_id_finance_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_pocket_id_finance_pockets_id_fk" FOREIGN KEY ("pocket_id") REFERENCES "public"."finance_pockets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_category_id_finance_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."finance_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transfers" ADD CONSTRAINT "finance_transfers_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transfers" ADD CONSTRAINT "finance_transfers_from_account_id_finance_accounts_id_fk" FOREIGN KEY ("from_account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transfers" ADD CONSTRAINT "finance_transfers_to_account_id_finance_accounts_id_fk" FOREIGN KEY ("to_account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_logs" ADD CONSTRAINT "food_logs_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_logs" ADD CONSTRAINT "food_logs_place_id_food_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."food_places"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_meal_plans" ADD CONSTRAINT "food_meal_plans_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_meal_plans" ADD CONSTRAINT "food_meal_plans_recipe_id_food_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."food_recipes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_pantry_items" ADD CONSTRAINT "food_pantry_items_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_places" ADD CONSTRAINT "food_places_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_recipe_ingredients" ADD CONSTRAINT "food_recipe_ingredients_recipe_id_food_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."food_recipes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_recipes" ADD CONSTRAINT "food_recipes_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_buy_items" ADD CONSTRAINT "life_buy_items_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_chore_completions" ADD CONSTRAINT "life_chore_completions_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_chore_completions" ADD CONSTRAINT "life_chore_completions_chore_id_life_chores_id_fk" FOREIGN KEY ("chore_id") REFERENCES "public"."life_chores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_chores" ADD CONSTRAINT "life_chores_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_events" ADD CONSTRAINT "life_events_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_memories" ADD CONSTRAINT "life_memories_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_notes" ADD CONSTRAINT "life_notes_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_tasks" ADD CONSTRAINT "life_tasks_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_log_household_created_idx" ON "activity_log" USING btree ("household_id","created_at");--> statement-breakpoint
CREATE INDEX "household_invites_household_idx" ON "household_invites" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "household_members_user_idx" ON "household_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "asset_services_asset_idx" ON "asset_services" USING btree ("asset_id","serviced_on");--> statement-breakpoint
CREATE UNIQUE INDEX "assets_household_code_uq" ON "assets" USING btree ("household_id","code_number");--> statement-breakpoint
CREATE INDEX "assets_household_category_idx" ON "assets" USING btree ("household_id","category");--> statement-breakpoint
CREATE UNIQUE INDEX "beauty_categories_household_name_uq" ON "beauty_categories" USING btree ("household_id","name") WHERE "beauty_categories"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "beauty_products_household_category_idx" ON "beauty_products" USING btree ("household_id","category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "beauty_stores_household_name_uq" ON "beauty_stores" USING btree ("household_id","name") WHERE "beauty_stores"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "beauty_wishlist_household_idx" ON "beauty_wishlist" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "cycle_care_checks_uq" ON "cycle_care_checks" USING btree ("profile_id","cycle_key","item");--> statement-breakpoint
CREATE UNIQUE INDEX "cycle_day_logs_profile_day_uq" ON "cycle_day_logs" USING btree ("profile_id","logged_on") WHERE "cycle_day_logs"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "cycle_intimacy_profile_date_idx" ON "cycle_intimacy_logs" USING btree ("profile_id","occurred_on");--> statement-breakpoint
CREATE UNIQUE INDEX "cycle_periods_profile_start_uq" ON "cycle_periods" USING btree ("profile_id","started_on") WHERE "cycle_periods"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "cycle_profiles_household_uq" ON "cycle_profiles" USING btree ("household_id") WHERE "cycle_profiles"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "finance_accounts_household_name_uq" ON "finance_accounts" USING btree ("household_id","name") WHERE "finance_accounts"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "finance_accounts_household_idx" ON "finance_accounts" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_bill_payments_bill_period_uq" ON "finance_bill_payments" USING btree ("bill_id","period") WHERE "finance_bill_payments"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "finance_bills_household_idx" ON "finance_bills" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_categories_household_type_name_uq" ON "finance_categories" USING btree ("household_id","type","name") WHERE "finance_categories"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "finance_categories_household_idx" ON "finance_categories" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "finance_goal_contrib_goal_idx" ON "finance_goal_contributions" USING btree ("goal_id");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_goals_household_name_uq" ON "finance_goals" USING btree ("household_id","name") WHERE "finance_goals"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "finance_income_plans_household_idx" ON "finance_income_plans" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_income_receipts_plan_period_uq" ON "finance_income_receipts" USING btree ("plan_id","period") WHERE "finance_income_receipts"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "finance_pockets_household_name_uq" ON "finance_pockets" USING btree ("household_id","name") WHERE "finance_pockets"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "finance_pockets_household_idx" ON "finance_pockets" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_tags_household_name_uq" ON "finance_tags" USING btree ("household_id","name") WHERE "finance_tags"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "finance_tx_tags_tag_idx" ON "finance_transaction_tags" USING btree ("tag_id");--> statement-breakpoint
CREATE INDEX "finance_tx_household_date_idx" ON "finance_transactions" USING btree ("household_id","occurred_at");--> statement-breakpoint
CREATE INDEX "finance_tx_account_idx" ON "finance_transactions" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "finance_tx_pocket_idx" ON "finance_transactions" USING btree ("pocket_id");--> statement-breakpoint
CREATE INDEX "finance_tx_category_idx" ON "finance_transactions" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "finance_transfers_household_date_idx" ON "finance_transfers" USING btree ("household_id","occurred_at");--> statement-breakpoint
CREATE INDEX "food_logs_household_date_idx" ON "food_logs" USING btree ("household_id","eaten_on");--> statement-breakpoint
CREATE UNIQUE INDEX "food_meal_plans_day_slot_uq" ON "food_meal_plans" USING btree ("household_id","planned_on","slot") WHERE "food_meal_plans"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "food_pantry_household_expiry_idx" ON "food_pantry_items" USING btree ("household_id","expires_on");--> statement-breakpoint
CREATE INDEX "food_places_household_status_idx" ON "food_places" USING btree ("household_id","status");--> statement-breakpoint
CREATE INDEX "food_recipe_ingredients_recipe_idx" ON "food_recipe_ingredients" USING btree ("recipe_id");--> statement-breakpoint
CREATE INDEX "food_recipes_household_idx" ON "food_recipes" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "life_buy_items_household_idx" ON "life_buy_items" USING btree ("household_id","checked_at");--> statement-breakpoint
CREATE INDEX "life_chore_completions_chore_idx" ON "life_chore_completions" USING btree ("chore_id","done_on");--> statement-breakpoint
CREATE INDEX "life_chore_completions_household_idx" ON "life_chore_completions" USING btree ("household_id","done_on");--> statement-breakpoint
CREATE INDEX "life_chores_household_idx" ON "life_chores" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "life_events_household_start_idx" ON "life_events" USING btree ("household_id","starts_at");--> statement-breakpoint
CREATE INDEX "life_memories_household_date_idx" ON "life_memories" USING btree ("household_id","occurred_on");--> statement-breakpoint
CREATE INDEX "life_notes_household_idx" ON "life_notes" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "life_tasks_household_idx" ON "life_tasks" USING btree ("household_id","completed_at");