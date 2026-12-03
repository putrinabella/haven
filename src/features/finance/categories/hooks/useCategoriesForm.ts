"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { categoriesService } from "../categories.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const useCategoriesForm = () =>
  useBaseForm({ service: categoriesService, refresh: ["finance", "life"] });
