import type { Field } from "@/shared/ui/form";
import type { Difficulty } from "../recipes/recipes.types";
import { DIFFICULTY, KINDS, PANTRY_CATEGORIES } from "./options";

/** Labels for the two rating slots, e.g. ["Your rating", "Yoga's rating"] (see useRaterLabels). */
export type RaterLabels = [first: string, second: string];

/** Tap-to-rate stars for both partners; the slots keep their stored names (ratingHis / ratingHer). */
const ratingFields = ([first, second]: RaterLabels): Field[] => [
  { name: "ratingHis", label: first, type: "rating" },
  { name: "ratingHer", label: second, type: "rating" },
];

export const logFields = (raters: RaterLabels): Field[] => [
  {
    name: "dishName",
    label: "Dish",
    required: true,
    placeholder: "Soto Banjar",
  },
  {
    name: "placeName",
    label: "Place",
    placeholder: "Soto Bawah Jembatan",
    half: true,
  },
  {
    name: "eatenOn",
    label: "Date",
    type: "date",
    required: true,
    half: true,
  },
  {
    name: "kind",
    label: "Type",
    type: "select",
    required: true,
    half: true,
    options: KINDS.map(([value, label]) => ({ value, label })),
  },
  { name: "price", label: "Price", type: "money", half: true },
  ...ratingFields(raters),
  {
    name: "tags",
    label: "Tags (separate with commas)",
    type: "tags",
    placeholder: "spicy, breakfast",
  },
  { name: "isFavorite", label: "Favourite", type: "toggle" },
  { name: "photoUrl", label: "Photo", type: "photo", upload: "food" },
  { name: "note", label: "Note", type: "textarea" },
];

export const placeFields: Field[] = [
  { name: "name", label: "Place name", required: true },
  {
    name: "cuisine",
    label: "Cuisine",
    placeholder: "Banjar, Japanese…",
    half: true,
  },
  { name: "area", label: "Area", placeholder: "Siring", half: true },
  { name: "mustTry", label: "Must try", type: "textarea" },
  { name: "isFavorite", label: "Favourite", type: "toggle" },
];

export const visitFields = (raters: RaterLabels): Field[] => [
  { name: "dishName", label: "What did you order?", empty: "omit" },
  { name: "price", label: "Total price", type: "money" },
  ...ratingFields(raters),
  { name: "isFavorite", label: "Make it a favourite", type: "toggle" },
  { name: "note", label: "Note", type: "textarea" },
];

export const recipeFields: Field[] = [
  { name: "name", label: "Recipe name", required: true },
  {
    name: "prepMinutes",
    label: "Time (minutes)",
    type: "number",
    min: 0,
    max: 1440,
    half: true,
  },
  {
    name: "difficulty",
    label: "Difficulty",
    type: "select",
    required: true,
    half: true,
    options: (Object.keys(DIFFICULTY) as Difficulty[]).map((d) => ({
      value: d,
      label: DIFFICULTY[d][0],
    })),
  },
  {
    name: "ingredientsText",
    label: "Ingredients (one per line)",
    type: "textarea",
    placeholder: "Chicken - 500 g\nGarlic - 3 cloves\nSoy sauce",
    hint: "Write “name - quantity”. Quantity can be left empty.",
  },
  { name: "instructions", label: "Method", type: "textarea" },
  { name: "photoUrl", label: "Photo", type: "photo", upload: "recipes" },
];

export const pantryFields: Field[] = [
  { name: "name", label: "Ingredient", required: true, placeholder: "Spinach" },
  { name: "quantity", label: "Quantity", placeholder: "1 bunch", half: true },
  { name: "expiresOn", label: "Expires", type: "date", half: true },
  {
    name: "category",
    label: "Group",
    type: "select",
    required: true,
    options: PANTRY_CATEGORIES.map(([value, label]) => ({ value, label })),
  },
  { name: "note", label: "Note" },
];
