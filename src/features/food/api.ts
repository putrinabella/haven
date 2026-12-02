"use client";
import { useApi, useCrud } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";
import type { Field } from "@/shared/ui/form";

/* Client types and hooks for /api/v1/food/* (shapes from src/features/food/server). */

export type FoodKind = "meal" | "drink" | "dessert" | "snack" | "home_cooked";
export interface FoodLog {
  id: string;
  dishName: string;
  placeName: string | null;
  placeId: string | null;
  kind: FoodKind;
  eatenOn: string;
  price: string | null;
  priceLevel: number | null;
  ratingHis: number | null;
  ratingHer: number | null;
  averageRating: number | null;
  isFavorite: boolean;
  tags: string[];
  photoUrl: string | null;
  note: string | null;
}
export interface Place {
  id: string;
  name: string;
  cuisine: string | null;
  area: string | null;
  mustTry: string | null;
  status: "want_to_visit" | "visited";
  isFavorite: boolean;
  visitedAt: string | null;
}
export type Difficulty = "easy" | "medium" | "hard";
export interface Recipe {
  id: string;
  name: string;
  prepMinutes: number | null;
  difficulty: Difficulty;
  instructions: string | null;
  photoUrl: string | null;
  ingredientCount: number;
  missingCount?: number;
}
export interface RecipeDetail extends Recipe {
  ingredients: {
    id: string;
    name: string;
    quantity: string | null;
    inPantry?: boolean;
  }[];
}
export interface Suggestion {
  id: string;
  name: string;
  prepMinutes: number | null;
  difficulty: Difficulty;
  missing: string[];
  useSoon: string[];
  score: number;
  missingCount: number;
}
export interface PlannedMeal {
  id: string;
  plannedOn: string;
  slot: "breakfast" | "lunch" | "dinner";
  recipeId: string | null;
  note: string | null;
  recipe: {
    id: string;
    name: string;
    prepMinutes: number | null;
    difficulty: Difficulty;
  } | null;
  missing: string[];
}
export type PantryCategory =
  | "staples"
  | "protein"
  | "produce"
  | "seasoning"
  | "dairy"
  | "frozen"
  | "snacks"
  | "other";
export interface PantryItem {
  id: string;
  name: string;
  quantity: string | null;
  category: PantryCategory;
  expiresOn: string | null;
  note: string | null;
  daysLeft: number | null;
  status: "expired" | "use_soon" | "ok" | "no_date";
}

const F = "food";
export const useLogs = (size: number) =>
  useApi<{ items: FoodLog[]; meta: { total: number } }>(
    [F, "logs"],
    "/food/logs",
    { size },
    { keepPrevious: true },
  );
export const usePlaces = () => useApi<Place[]>([F, "places"], "/food/places");
export function useRecipes() {
  const { today } = useToday();
  return useApi<{ items: Recipe[]; meta: { total: number } }>(
    [F, "recipes"],
    "/food/recipes",
    { today, size: 100 },
  );
}
export function useRecipe(id: string | undefined) {
  const { today } = useToday();
  return useApi<RecipeDetail>(
    [F, "recipe", id],
    `/food/recipes/${id}`,
    { today },
    { enabled: !!id },
  );
}
export function useSuggestions() {
  const { today, tz } = useToday();
  return useApi<Suggestion[]>([F, "suggestions"], "/food/recipes/suggestions", {
    today,
    tz,
    limit: 3,
  });
}
export function useMealPlan(from: string, to: string) {
  const { today } = useToday();
  return useApi<{ meals: PlannedMeal[]; missingIngredients: string[] }>(
    [F, "plan"],
    "/food/meal-plan",
    {
      from,
      to,
      today,
    },
    { keepPrevious: true },
  );
}
export function usePantry() {
  const { today, tz } = useToday();
  return useApi<{
    items: PantryItem[];
    summary: { total: number; useSoon: number; expired: number };
  }>([F, "pantry"], "/food/pantry", { today, tz });
}

/** Food writes also touch the buy list (life). */
export const useFoodCrud = (path: string) => useCrud(path, ["food", "life"]);

export const KINDS: [FoodKind, string][] = [
  ["meal", "Food"],
  ["drink", "Drink"],
  ["dessert", "Dessert"],
  ["snack", "Snack"],
  ["home_cooked", "Home-cooked"],
];
export const DIFFICULTY: Record<Difficulty, [label: string, cls: string]> = {
  easy: ["Easy", "bg-sage/60 text-forest"],
  medium: ["Medium", "bg-butter text-gold-ink"],
  hard: ["Hard", "bg-blush text-terra"],
};
export const PANTRY_CATEGORIES: [PantryCategory, string, string][] = [
  ["produce", "Veg & fruit", "plant"],
  ["protein", "Protein", "fish"],
  ["staples", "Staples", "grains"],
  ["seasoning", "Spices & sauces", "flask"],
  ["dairy", "Dairy", "coffee"],
  ["frozen", "Frozen", "snowflake"],
  ["snacks", "Snack", "cookie"],
  ["other", "Other", "package"],
];

const ratingOptions = [1, 2, 3, 4, 5].map((n) => ({
  value: String(n),
  label: "★".repeat(n),
}));

export const logFields: Field[] = [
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
  {
    name: "ratingHis",
    label: "His rating",
    type: "select",
    options: ratingOptions,
    half: true,
  },
  {
    name: "ratingHer",
    label: "Her rating",
    type: "select",
    options: ratingOptions,
    half: true,
  },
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

export const visitFields: Field[] = [
  { name: "dishName", label: "What did you order?", empty: "omit" },
  { name: "price", label: "Total price", type: "money" },
  {
    name: "ratingHis",
    label: "His rating",
    type: "select",
    options: ratingOptions,
    half: true,
  },
  {
    name: "ratingHer",
    label: "Her rating",
    type: "select",
    options: ratingOptions,
    half: true,
  },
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

/** "Ayam - 500 g" lines <-> [{name, quantity}]. */
export const parseIngredients = (text: unknown) =>
  String(text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [name, ...rest] = l.split(/\s+[-–]\s+/);
      return {
        name: name!.slice(0, 120),
        quantity: rest.join(" - ").slice(0, 60) || null,
      };
    });
export const ingredientsText = (
  list: { name: string; quantity: string | null }[],
) =>
  list
    .map((g) => (g.quantity ? `${g.name} - ${g.quantity}` : g.name))
    .join("\n");

/** Ratings come from selects as strings. */
export const numberify = (v: Record<string, unknown>, keys: string[]) => {
  const out = { ...v };
  for (const k of keys)
    if (out[k] !== null && out[k] !== undefined) out[k] = Number(out[k]);
  return out;
};
