"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { recurringService } from "../recurring.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const useRecurringForm = () =>
  useBaseForm({ service: recurringService, refresh: ["finance", "life"] });
