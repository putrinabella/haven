"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { categoriesService } from "../categories.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useCategoriesDelete = () =>
  useBaseDelete({ service: categoriesService, refresh: ["finance", "life"] });
