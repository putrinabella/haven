import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
// Relative imports on purpose: drizzle-kit loads this file itself and does not resolve the "@/" alias.
import { activeOnly, baseColumns, money } from "../../db/columns";
import { householdOwned } from "../../db/schema";

export const foodPlaceStatus = pgEnum("food_place_status", [
  "want_to_visit",
  "visited",
]);

export const foodLogKind = pgEnum("food_log_kind", [
  "meal",
  "drink",
  "dessert",
  "snack",
  "home_cooked",
]);

export const foodDifficulty = pgEnum("food_difficulty", [
  "easy",
  "medium",
  "hard",
]);

export const foodPantryCategory = pgEnum("food_pantry_category", [
  "staples",
  "protein",
  "produce",
  "seasoning",
  "dairy",
  "frozen",
  "snacks",
  "other",
]);

export const foodMealSlot = pgEnum("food_meal_slot", [
  "breakfast",
  "lunch",
  "dinner",
]);

/** Restaurants, cafes, and spots: "want to visit" list and visited places. */
export const foodPlaces = pgTable(
  "food_places",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 120 }).notNull(),
    cuisine: varchar("cuisine", { length: 60 }),
    area: varchar("area", { length: 80 }),
    mustTry: text("must_try"),
    status: foodPlaceStatus("status").default("want_to_visit").notNull(),
    isFavorite: boolean("is_favorite").default(false).notNull(),
    visitedAt: timestamp("visited_at", { withTimezone: true }),
  },
  (t) => [
    index("food_places_household_status_idx").on(t.householdId, t.status),
    index("food_places_household_fav_idx").on(t.householdId, t.isFavorite),
  ],
);

/** Culinary journal for meals, drinks, snacks, and home-cooked food. */
export const foodLogs = pgTable(
  "food_logs",
  {
    ...baseColumns(),
    ...householdOwned(),
    dishName: varchar("dish_name", { length: 160 }).notNull(),
    placeName: varchar("place_name", { length: 120 }),
    placeId: uuid("place_id").references(() => foodPlaces.id),
    kind: foodLogKind("kind").default("meal").notNull(),
    eatenOn: date("eaten_on").notNull(),
    price: money("price"),
    ratingHis: integer("rating_his"),
    ratingHer: integer("rating_her"),
    isFavorite: boolean("is_favorite").default(false).notNull(),
    /** 1 = cheap, 2 = mid, 3 = pricey ("Rp", "Rp Rp", "Rp Rp Rp"), for when the exact price is not logged. */
    priceLevel: integer("price_level"),
    tags: text("tags")
      .array()
      .default(sql`'{}'::text[]`)
      .notNull(),
    /** https URL: an uploaded photo (Vercel Blob) or a pasted link. */
    photoUrl: text("photo_url"),
    note: text("note"),
  },
  (t) => [
    index("food_logs_household_date_idx").on(t.householdId, t.eatenOn),
    check(
      "food_logs_price_level_range",
      sql`${t.priceLevel} IS NULL OR ${t.priceLevel} BETWEEN 1 AND 3`,
    ),
    index("food_logs_place_idx").on(t.placeId),
    check(
      "food_logs_rating_his_range",
      sql`${t.ratingHis} IS NULL OR ${t.ratingHis} BETWEEN 1 AND 5`,
    ),
    check(
      "food_logs_rating_her_range",
      sql`${t.ratingHer} IS NULL OR ${t.ratingHer} BETWEEN 1 AND 5`,
    ),
    check("food_logs_price_nonneg", sql`${t.price} IS NULL OR ${t.price} >= 0`),
  ],
);

export const foodRecipes = pgTable(
  "food_recipes",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 120 }).notNull(),
    prepMinutes: integer("prep_minutes"),
    difficulty: foodDifficulty("difficulty").default("easy").notNull(),
    instructions: text("instructions"),
    photoUrl: text("photo_url"),
  },
  (t) => [
    index("food_recipes_household_idx").on(t.householdId),
    check(
      "food_recipes_prep_minutes_nonneg",
      sql`${t.prepMinutes} IS NULL OR ${t.prepMinutes} >= 0`,
    ),
  ],
);

/** Child rows of a recipe: cascade on purge, no separate soft delete needed. */
export const foodRecipeIngredients = pgTable(
  "food_recipe_ingredients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => foodRecipes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    quantity: varchar("quantity", { length: 60 }),
  },
  (t) => [
    index("food_recipe_ingredients_recipe_idx").on(t.recipeId),
    check("food_recipe_ingredients_position_nonneg", sql`${t.position} >= 0`),
  ],
);

/** What is in the kitchen. Recipes and the meal plan check ingredients against it. */
export const foodPantryItems = pgTable(
  "food_pantry_items",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 120 }).notNull(),
    quantity: varchar("quantity", { length: 40 }),
    category: foodPantryCategory("category").default("other").notNull(),
    expiresOn: date("expires_on"),
    note: text("note"),
  },
  (t) => [
    index("food_pantry_household_expiry_idx").on(t.householdId, t.expiresOn),
  ],
);

/** A planned meal: a recipe, or just a note ("eating out"). One per date and slot. */
export const foodMealPlans = pgTable(
  "food_meal_plans",
  {
    ...baseColumns(),
    ...householdOwned(),
    plannedOn: date("planned_on").notNull(),
    slot: foodMealSlot("slot").default("dinner").notNull(),
    recipeId: uuid("recipe_id").references(() => foodRecipes.id),
    note: varchar("note", { length: 200 }),
  },
  (t) => [
    uniqueIndex("food_meal_plans_day_slot_uq")
      .on(t.householdId, t.plannedOn, t.slot)
      .where(activeOnly(t)),
    check(
      "food_meal_plans_has_content",
      sql`${t.recipeId} IS NOT NULL OR ${t.note} IS NOT NULL`,
    ),
  ],
);
