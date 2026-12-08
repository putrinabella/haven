-- Beauty: the household's own categories, beside the built-in ones.
CREATE TABLE "beauty_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(40) NOT NULL,
	"icon_slug" varchar(40)
);
--> statement-breakpoint
ALTER TABLE "beauty_products" ADD COLUMN "custom_category_id" uuid;--> statement-breakpoint
ALTER TABLE "beauty_wishlist" ADD COLUMN "custom_category_id" uuid;--> statement-breakpoint
ALTER TABLE "beauty_categories" ADD CONSTRAINT "beauty_categories_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "beauty_categories_household_name_uq" ON "beauty_categories" USING btree ("household_id",lower("name")) WHERE "beauty_categories"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "beauty_products" ADD CONSTRAINT "beauty_products_custom_category_id_beauty_categories_id_fk" FOREIGN KEY ("custom_category_id") REFERENCES "public"."beauty_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_wishlist" ADD CONSTRAINT "beauty_wishlist_custom_category_id_beauty_categories_id_fk" FOREIGN KEY ("custom_category_id") REFERENCES "public"."beauty_categories"("id") ON DELETE no action ON UPDATE no action;