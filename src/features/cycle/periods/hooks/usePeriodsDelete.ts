"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { periodsService } from "../periods.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const usePeriodsDelete = () =>
  useBaseDelete({ service: periodsService, refresh: ["cycle", "calendar"] });
