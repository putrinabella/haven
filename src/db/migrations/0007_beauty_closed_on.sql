-- Beauty: the day a bottle was used up, expired or thrown away (cost per month of use).
-- Bottles closed before this column existed get their last-change date, the best record there is.
ALTER TABLE "beauty_product_units" ADD COLUMN "closed_on" date;--> statement-breakpoint
UPDATE "beauty_product_units" SET "closed_on" = "updated_at"::date
WHERE "status" IN ('finished', 'expired', 'discarded');
