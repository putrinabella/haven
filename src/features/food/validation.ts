import { z } from "zod";
import {
  dateOnly,
  dayRange,
  photoRef,
  id,
  nonEmpty,
  nonNegativeMoney,
  pageQuery,
  queryBool,
  searchField,
  todayQuery,
} from "@/server/validation";

const rating = z.number().int().min(1).max(5);
const text = (n: number) => z.string().trim().max(n);
const kind = z.enum(["meal", "drink", "dessert", "snack", "home_cooked"]);
const placeStatus = z.enum(["want_to_visit", "visited"]);
const difficulty = z.enum(["easy", "medium", "hard"]);
const priceLevel = z.number().int().min(1).max(3);
const tags = z
  .array(z.string().trim().min(1).max(30))
  .max(10)
  .transform((t) => [...new Set(t)]);
const pantryCategory = z.enum([
  "staples",
  "protein",
  "produce",
  "seasoning",
  "dairy",
  "frozen",
  "snacks",
  "other",
]);
const slot = z.enum(["breakfast", "lunch", "dinner"]);

/* ---- food journal ---- */

export const logCreate = z.object({
  dishName: z.string().trim().min(1).max(160),
  placeName: text(120).nullable().optional(),
  placeId: id.nullable().optional(),
  kind: kind.default("meal"),
  eatenOn: dateOnly,
  price: nonNegativeMoney.nullable().optional(),
  priceLevel: priceLevel.nullable().optional(),
  ratingHis: rating.nullable().optional(),
  ratingHer: rating.nullable().optional(),
  isFavorite: z.boolean().default(false),
  tags: tags.default([]),
  photoUrl: photoRef.nullable().optional(),
  note: text(2000).nullable().optional(),
});

export const logUpdate = nonEmpty({
  dishName: z.string().trim().min(1).max(160),
  placeName: text(120).nullable(),
  placeId: id.nullable(),
  kind,
  eatenOn: dateOnly,
  price: nonNegativeMoney.nullable(),
  priceLevel: priceLevel.nullable(),
  ratingHis: rating.nullable(),
  ratingHer: rating.nullable(),
  isFavorite: z.boolean(),
  tags,
  photoUrl: photoRef.nullable(),
  note: text(2000).nullable(),
});

export const logQuery = z.object({
  ...pageQuery,
  search: searchField,
  kind: kind.optional(),
  placeId: id.optional(),
  favorite: queryBool.optional(),
  minRating: z.coerce.number().int().min(1).max(5).optional(),
  /** One tag, exact match. */
  tag: z.string().trim().min(1).max(30).optional(),
});

/* ---- places ---- */

export const placeCreate = z.object({
  name: z.string().trim().min(1).max(120),
  cuisine: text(60).nullable().optional(),
  area: text(80).nullable().optional(),
  mustTry: text(1000).nullable().optional(),
  status: placeStatus.default("want_to_visit"),
  isFavorite: z.boolean().default(false),
  visitedAt: z.iso.datetime().nullable().optional(),
});

export const placeUpdate = nonEmpty({
  name: z.string().trim().min(1).max(120),
  cuisine: text(60).nullable(),
  area: text(80).nullable(),
  mustTry: text(1000).nullable(),
  status: placeStatus,
  isFavorite: z.boolean(),
  visitedAt: z.iso.datetime().nullable(),
});

export const placeQuery = z.object({
  ...pageQuery,
  search: searchField,
  status: placeStatus.optional(),
  favorite: queryBool.optional(),
});

/** "Mark Visited": also writes a food-log entry. `eatenOn` is the client's local date. */
export const visitBody = z.object({
  eatenOn: dateOnly,
  dishName: z.string().trim().min(1).max(160).optional(),
  price: nonNegativeMoney.nullable().optional(),
  ratingHis: rating.nullable().optional(),
  ratingHer: rating.nullable().optional(),
  isFavorite: z.boolean().optional(),
  note: text(2000).nullable().optional(),
});

/* ---- recipes ---- */

const ingredient = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: text(60).nullable().optional(),
});

export const recipeCreate = z.object({
  name: z.string().trim().min(1).max(120),
  prepMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  difficulty: difficulty.default("easy"),
  instructions: text(10_000).nullable().optional(),
  photoUrl: photoRef.nullable().optional(),
  ingredients: z.array(ingredient).max(100).default([]),
});

export const recipeUpdate = nonEmpty({
  name: z.string().trim().min(1).max(120),
  prepMinutes: z.number().int().min(0).max(1440).nullable(),
  difficulty,
  instructions: text(10_000).nullable(),
  photoUrl: photoRef.nullable(),
  ingredients: z.array(ingredient).max(100),
});

/** With `today`, each recipe also gets `missingCount` (ingredients not in the pantry). */
export const recipeQuery = z.object({
  ...pageQuery,
  search: searchField,
  difficulty: difficulty.optional(),
  today: dateOnly.optional(),
});

export const recipeGetQuery = z.object({ today: dateOnly.optional() });

export const suggestionsQuery = z.object({
  ...todayQuery,
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

/* ---- pantry ---- */

export const pantryCreate = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: text(40).nullable().optional(),
  category: pantryCategory.default("other"),
  expiresOn: dateOnly.nullable().optional(),
  note: text(500).nullable().optional(),
});

export const pantryUpdate = nonEmpty({
  name: z.string().trim().min(1).max(120),
  quantity: text(40).nullable(),
  category: pantryCategory,
  expiresOn: dateOnly.nullable(),
  note: text(500).nullable(),
});

export const pantryQuery = z.object({
  ...todayQuery,
  search: searchField,
  category: pantryCategory.optional(),
});

/** "Used up": removes it from the pantry and (by default) puts it on the buy list. */
export const usedUpBody = z.object({
  addToBuyList: z.boolean().default(true),
});

/* ---- meal plan ---- */

export const mealPlanSet = z
  .object({
    plannedOn: dateOnly,
    slot: slot.default("dinner"),
    recipeId: id.nullable().optional(),
    note: text(200).nullable().optional(),
  })
  .refine((v) => v.recipeId || v.note, {
    message: "Choose a recipe or write a note",
    path: ["recipeId"],
  });

export const mealPlanDelete = z.object({
  plannedOn: dateOnly,
  slot: slot.default("dinner"),
});

/** Fills the empty days of [from, to] with the best-scoring recipes not already planned in that range. */
export const mealPlanAutofill = dayRange(31).and(
  z.object({ today: dateOnly, slot: slot.default("dinner") }),
);

export const mealPlanRange = dayRange(62).and(z.object({ today: dateOnly }));
