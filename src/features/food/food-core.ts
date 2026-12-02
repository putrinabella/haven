// Pantry matching and dinner suggestions. Pure, unit-tested.
import { diffDays } from "../../server/date-core.ts";

/** Case, accent and spacing-insensitive form of an item name. */
export const normalizeName = (s: string): string =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Same grocery item? Exact after normalizing, or one name contains the other ("Telur" ~ "Telur ayam").
 * Very short names only match exactly, so "es" never matches "Kecap manis".
 */
export function sameItem(a: string, b: string): boolean {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (x === y) return true;
  if (x.length < 3 || y.length < 3) return false;
  return x.includes(y) || y.includes(x);
}

export interface PantryLike {
  name: string;
  expiresOn: string | null;
}

/** Usable stock: not expired on `today`. */
export const usable = (p: PantryLike, today: string) => p.expiresOn === null || p.expiresOn >= today;

export const inPantry = (ingredient: string, pantry: PantryLike[], today: string) =>
  pantry.some((p) => usable(p, today) && sameItem(p.name, ingredient));

/** Days left before a pantry item expires (negative = expired), null without a date. */
export const daysLeft = (p: PantryLike, today: string) => (p.expiresOn === null ? null : diffDays(today, p.expiresOn));

/** Pantry items expiring within this many days are "use first". */
export const USE_SOON_DAYS = 4;

export interface RecipeScore {
  missing: string[];
  /** Ingredients that would use up pantry items about to expire. */
  useSoon: string[];
  score: number;
}

/** Higher is a better pick for tonight: rescues expiring food, needs little shopping, not too long. */
export function scoreRecipe(ingredients: string[], prepMinutes: number | null, pantry: PantryLike[], today: string): RecipeScore {
  const missing = ingredients.filter((i) => !inPantry(i, pantry, today));
  const useSoon = ingredients.filter((i) =>
    pantry.some((p) => {
      const d = daysLeft(p, today);
      return d !== null && d >= 0 && d <= USE_SOON_DAYS && sameItem(p.name, i);
    }),
  );
  const score = useSoon.length * 3 - missing.length * 2 - (prepMinutes !== null && prepMinutes > 40 ? 1 : 0);
  return { missing, useSoon, score };
}
