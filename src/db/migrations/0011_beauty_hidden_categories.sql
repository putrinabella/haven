-- Beauty: built-in categories a household hides from the category picker.
CREATE TABLE "beauty_hidden_categories" (
	"household_id" uuid NOT NULL,
	"category" "beauty_category" NOT NULL,
	CONSTRAINT "beauty_hidden_categories_household_id_category_pk" PRIMARY KEY("household_id","category")
);
--> statement-breakpoint
ALTER TABLE "beauty_hidden_categories" ADD CONSTRAINT "beauty_hidden_categories_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;