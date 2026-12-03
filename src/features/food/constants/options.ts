import type { FoodKind } from "../logs/logs.types";
import type { PantryCategory } from "../pantry/pantry.types";
import type { Difficulty } from "../recipes/recipes.types";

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
