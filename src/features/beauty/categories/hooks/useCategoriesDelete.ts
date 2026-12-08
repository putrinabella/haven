"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { categoriesService } from "../categories.service";

/** Delete with "Undo" in the toast; its products and wishes show under Other until it comes back. */
export const useCategoriesDelete = () =>
  useBaseDelete({ service: categoriesService, refresh: ["beauty"] });
