"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { choresService } from "../chores.service";
import type { Chore } from "../chores.types";

/** Marks a chore done. */
export const useChoresDone = () =>
  useBaseAction({
    mutationFn: ({ chore, doneOn }: { chore: Chore; doneOn: string }) =>
      choresService.done(chore.id, doneOn),
    refresh: ["life", "finance"],
    message: "Done. Nice one!",
  });
