"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { choresService } from "../chores.service";

/** Create / update for <FormSheet>; refreshes life, finance and Home. */
export const useChoresForm = () =>
  useBaseForm({ service: choresService, refresh: ["life", "finance"] });
