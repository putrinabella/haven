"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { choresService } from "../chores.service";

/** Takes back a finished chore and its points. */
export const useChoresUndoDone = () =>
  useBaseAction({
    mutationFn: (completionId: string) => choresService.undoDone(completionId),
    refresh: ["life", "finance"],
    message: "Cancelled",
  });
