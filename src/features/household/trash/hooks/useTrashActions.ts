"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { trashService } from "../trash.service";

// A restored thing can show up on any screen (and the calendar), so every module refreshes.
const REFRESH = [
  "household",
  "life",
  "finance",
  "food",
  "beauty",
  "calendar",
] as const;

/** Bring one thing back from the trash, at any age. */
export const useTrashRestore = () =>
  useBaseAction({
    mutationFn: trashService.restore,
    refresh: REFRESH,
    message: null,
  });

/** Erase one thing in the trash for good (owner only). */
export const useTrashPurge = () =>
  useBaseAction({
    mutationFn: trashService.purge,
    refresh: ["household"],
    message: null,
  });
