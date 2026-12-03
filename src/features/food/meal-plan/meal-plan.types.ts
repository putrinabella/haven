import type { Difficulty } from "../recipes/recipes.types";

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

export interface MealPlan {
  meals: PlannedMeal[];
  missingIngredients: string[];
}

export type MealSlot = PlannedMeal["slot"];
