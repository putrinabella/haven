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
  ["meal", "Makanan"],
  ["drink", "Minuman"],
  ["dessert", "Dessert"],
  ["snack", "Camilan"],
  ["home_cooked", "Masak sendiri"],
];
export const DIFFICULTY: Record<Difficulty, [label: string, cls: string]> = {
  easy: ["Mudah", "bg-sage/60 text-forest"],
  medium: ["Sedang", "bg-butter text-gold-ink"],
  hard: ["Sulit", "bg-blush text-terra"],
};
export const PANTRY_CATEGORIES: [PantryCategory, string, string][] = [
  ["produce", "Sayur & buah", "plant"],
  ["protein", "Protein", "fish"],
  ["staples", "Bahan pokok", "grains"],
  ["seasoning", "Bumbu & saus", "flask"],
  ["dairy", "Susu & olahan", "coffee"],
  ["frozen", "Beku", "snowflake"],
  ["snacks", "Camilan", "cookie"],
  ["other", "Lainnya", "package"],
];

const ratingOptions = [1, 2, 3, 4, 5].map((n) => ({
  value: String(n),
  label: "★".repeat(n),
}));

export const logFields: Field[] = [
  {
    name: "dishName",
    label: "Menu",
    required: true,
    placeholder: "Soto Banjar",
  },
  {
    name: "placeName",
    label: "Tempat",
    placeholder: "Soto Bawah Jembatan",
    half: true,
  },
  {
    name: "eatenOn",
    label: "Tanggal",
    type: "date",
    required: true,
    half: true,
  },
  {
    name: "kind",
    label: "Jenis",
    type: "select",
    required: true,
    half: true,
    options: KINDS.map(([value, label]) => ({ value, label })),
  },
  { name: "price", label: "Harga", type: "money", half: true },
  {
    name: "ratingHis",
    label: "Rating dia (cowok)",
    type: "select",
    options: ratingOptions,
    half: true,
  },
  {
    name: "ratingHer",
    label: "Rating dia (cewek)",
    type: "select",
    options: ratingOptions,
    half: true,
  },
  {
    name: "tags",
    label: "Tag (pisahkan dengan koma)",
    type: "tags",
    placeholder: "pedas, sarapan",
  },
  { name: "isFavorite", label: "Favorit", type: "toggle" },
  { name: "photoUrl", label: "Link foto (https)", placeholder: "https://…" },
  { name: "note", label: "Catatan", type: "textarea" },
];

export const placeFields: Field[] = [
  { name: "name", label: "Nama tempat", required: true },
  {
    name: "cuisine",
    label: "Jenis masakan",
    placeholder: "Banjar, Jepang…",
    half: true,
  },
  { name: "area", label: "Area", placeholder: "Siring", half: true },
  { name: "mustTry", label: "Wajib coba", type: "textarea" },
  { name: "isFavorite", label: "Favorit", type: "toggle" },
];

export const visitFields: Field[] = [
  { name: "dishName", label: "Pesan apa?", empty: "omit" },
  { name: "price", label: "Total harga", type: "money" },
  {
    name: "ratingHis",
    label: "Rating dia (cowok)",
    type: "select",
    options: ratingOptions,
    half: true,
  },
  {
    name: "ratingHer",
    label: "Rating dia (cewek)",
    type: "select",
    options: ratingOptions,
    half: true,
  },
  { name: "isFavorite", label: "Jadikan favorit", type: "toggle" },
  { name: "note", label: "Catatan", type: "textarea" },
];

export const recipeFields: Field[] = [
  { name: "name", label: "Nama resep", required: true },
  {
    name: "prepMinutes",
    label: "Waktu (menit)",
    type: "number",
    min: 0,
    max: 1440,
    half: true,
  },
  {
    name: "difficulty",
    label: "Tingkat",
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
    label: "Bahan (satu per baris)",
    type: "textarea",
    placeholder: "Ayam - 500 g\nBawang putih - 3 siung\nKecap",
    hint: "Tulis “nama - jumlah”. Jumlah boleh dikosongkan.",
  },
  { name: "instructions", label: "Cara membuat", type: "textarea" },
];

export const pantryFields: Field[] = [
  { name: "name", label: "Bahan", required: true, placeholder: "Bayam" },
  { name: "quantity", label: "Jumlah", placeholder: "1 ikat", half: true },
  { name: "expiresOn", label: "Kedaluwarsa", type: "date", half: true },
  {
    name: "category",
    label: "Kelompok",
    type: "select",
    required: true,
    options: PANTRY_CATEGORIES.map(([value, label]) => ({ value, label })),
  },
  { name: "note", label: "Catatan" },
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
