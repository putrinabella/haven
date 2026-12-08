"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { goalsService } from "../goals.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useGoalsDelete = () =>
  useBaseDelete({ service: goalsService, refresh: ["finance", "life"] });
