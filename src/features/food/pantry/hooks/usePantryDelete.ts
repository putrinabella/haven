"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { pantryService } from "../pantry.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const usePantryDelete = () =>
  useBaseDelete({ service: pantryService, refresh: ["food", "life"] });
