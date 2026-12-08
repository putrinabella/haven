"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { pantryService } from "../pantry.service";

/** Create / update for <FormSheet>; refreshes food, life and Home. */
export const usePantryForm = () =>
  useBaseForm({ service: pantryService, refresh: ["food", "life"] });
