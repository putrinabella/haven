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
