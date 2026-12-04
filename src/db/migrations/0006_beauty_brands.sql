-- Beauty: brands replace stores. Each product and wish now points to a brand (optional purchase link);
-- the brand names they carried become brand rows (one per household and name, ignoring case).
CREATE TABLE "beauty_brands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"household_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"name" varchar(80) NOT NULL,
	"store_url" text
);
--> statement-breakpoint
ALTER TABLE "beauty_brands" ADD CONSTRAINT "beauty_brands_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "beauty_brands_household_name_uq" ON "beauty_brands" USING btree ("household_id",lower("name")) WHERE "beauty_brands"."deleted_at" IS NULL;--> statement-breakpoint
INSERT INTO "beauty_brands" ("household_id", "created_by", "name")
SELECT DISTINCT ON (x.household_id, lower(x.name)) x.household_id, x.created_by, x.name
FROM (
	SELECT "household_id", "created_by", btrim("brand") AS name, "created_at" FROM "beauty_products"
	UNION ALL
	SELECT "household_id", "created_by", btrim("brand") AS name, "created_at" FROM "beauty_wishlist"
) x
ORDER BY x.household_id, lower(x.name), x.created_at;--> statement-breakpoint
ALTER TABLE "beauty_products" ADD COLUMN "brand_id" uuid;--> statement-breakpoint
ALTER TABLE "beauty_wishlist" ADD COLUMN "brand_id" uuid;--> statement-breakpoint
UPDATE "beauty_products" p SET "brand_id" = b."id" FROM "beauty_brands" b
WHERE b."household_id" = p."household_id" AND lower(b."name") = lower(btrim(p."brand")) AND b."deleted_at" IS NULL;--> statement-breakpoint
UPDATE "beauty_wishlist" w SET "brand_id" = b."id" FROM "beauty_brands" b
WHERE b."household_id" = w."household_id" AND lower(b."name") = lower(btrim(w."brand")) AND b."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "beauty_products" ALTER COLUMN "brand_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "beauty_wishlist" ALTER COLUMN "brand_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "beauty_products" ADD CONSTRAINT "beauty_products_brand_id_beauty_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."beauty_brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beauty_wishlist" ADD CONSTRAINT "beauty_wishlist_brand_id_beauty_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."beauty_brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "beauty_products_brand_idx" ON "beauty_products" USING btree ("brand_id");--> statement-breakpoint
ALTER TABLE "beauty_products" DROP COLUMN "brand";--> statement-breakpoint
ALTER TABLE "beauty_wishlist" DROP COLUMN "brand";--> statement-breakpoint
ALTER TABLE "beauty_product_units" ADD COLUMN "batch" varchar(60);--> statement-breakpoint
ALTER TABLE "beauty_product_units" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "beauty_product_units" DROP CONSTRAINT "beauty_product_units_store_id_beauty_stores_id_fk";--> statement-breakpoint
ALTER TABLE "beauty_products" DROP CONSTRAINT "beauty_products_store_id_beauty_stores_id_fk";--> statement-breakpoint
ALTER TABLE "beauty_wishlist" DROP CONSTRAINT "beauty_wishlist_store_id_beauty_stores_id_fk";--> statement-breakpoint
ALTER TABLE "beauty_product_units" DROP COLUMN "store_id";--> statement-breakpoint
ALTER TABLE "beauty_products" DROP COLUMN "store_id";--> statement-breakpoint
ALTER TABLE "beauty_wishlist" DROP COLUMN "store_id";--> statement-breakpoint
DROP TABLE "beauty_stores";--> statement-breakpoint
DROP TYPE "public"."beauty_store_kind";
