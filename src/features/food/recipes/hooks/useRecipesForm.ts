"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { recipesService } from "../recipes.service";

/** Create / update for <FormSheet>; refreshes food, life and Home. */
export const useRecipesForm = () =>
  useBaseForm({ service: recipesService, refresh: ["food", "life"] });
