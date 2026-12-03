"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { recipesService } from "../recipes.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useRecipesDelete = () =>
  useBaseDelete({ service: recipesService, refresh: ["food", "life"] });
