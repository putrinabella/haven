"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { goalsService } from "../goals.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const useGoalsForm = () =>
  useBaseForm({ service: goalsService, refresh: ["finance", "life"] });
