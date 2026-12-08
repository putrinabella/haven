"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { recurringService } from "../recurring.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useRecurringDelete = () =>
  useBaseDelete({ service: recurringService, refresh: ["finance", "life"] });
