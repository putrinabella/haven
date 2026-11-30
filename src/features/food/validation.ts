import { z } from "zod";
import {
  dateOnly,
  id,
  nonEmpty,
  nonNegativeMoney,
  pageQuery,
} from "@/server/validation";

const rating = z.number().int().min(1).max(5);
const text = (n: number) => z.string().trim().max(n);
const searchField = z.string().trim().max(120).optional();
const kind = z.enum(["meal", "drink", "dessert", "snack", "home_cooked"]);
const placeStatus = z.enum(["want_to_visit", "visited"]);
const difficulty = z.enum(["easy", "medium", "hard"]);

export const logCreate = z.object({
  dishName: z.string().trim().min(1).max(160),
  placeName: text(120).nullable().optional(),
  placeId: id.nullable().optional(),
  kind: kind.default("meal"),
  eatenOn: dateOnly,
  price: nonNegativeMoney.nullable().optional(),
  ratingHis: rating.nullable().optional(),
  ratingHer: rating.nullable().optional(),
  isFavorite: z.boolean().default(false),
  note: text(2000).nullable().optional(),
});

export const logUpdate = nonEmpty({
  dishName: z.string().trim().min(1).max(160),
  placeName: text(120).nullable(),
  placeId: id.nullable(),
  kind,
  eatenOn: dateOnly,
  price: nonNegativeMoney.nullable(),
  ratingHis: rating.nullable(),
  ratingHer: rating.nullable(),
  isFavorite: z.boolean(),
  note: text(2000).nullable(),
});

export const logQuery = z.object({
  ...pageQuery,
  search: searchField,
  kind: kind.optional(),
  placeId: id.optional(),
  favorite: z.coerce.boolean().optional(),
  minRating: rating.optional(),
});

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
  favorite: z.coerce.boolean().optional(),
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

const ingredient = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: text(60).nullable().optional(),
});

export const recipeCreate = z.object({
  name: z.string().trim().min(1).max(120),
  prepMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  difficulty: difficulty.default("easy"),
  instructions: text(10_000).nullable().optional(),
  ingredients: z.array(ingredient).max(100).default([]),
});

export const recipeUpdate = nonEmpty({
  name: z.string().trim().min(1).max(120),
  prepMinutes: z.number().int().min(0).max(1440).nullable(),
  difficulty,
  instructions: text(10_000).nullable(),
  ingredients: z.array(ingredient).max(100),
});

export const recipeQuery = z.object({
  ...pageQuery,
  search: searchField,
  difficulty: difficulty.optional(),
});
