"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { periodsService } from "../periods.service";

/** Create / update for <FormSheet>; refreshes cycle, calendar and Home. */
export const usePeriodsForm = () =>
  useBaseForm({ service: periodsService, refresh: ["cycle", "calendar"] });
