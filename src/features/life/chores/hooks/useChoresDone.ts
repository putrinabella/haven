"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { t } from "@/shared/i18n";
import { choresService } from "../chores.service";
import type { Chore } from "../chores.types";

/** Marks a chore done and shows the points earned. */
export const useChoresDone = () =>
  useBaseAction({
    mutationFn: ({ chore, doneOn }: { chore: Chore; doneOn: string }) =>
      choresService.done(chore.id, doneOn),
    refresh: ["life", "finance"],
    message: (_, { chore }) => t("+{n} points", { n: chore.points }),
  });
