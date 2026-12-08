"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { choresService } from "../chores.service";

/** Says thank you for a chore your partner did (they get a small notification). */
export const useChoresThank = () =>
  useBaseAction({
    mutationFn: (completionId: string) => choresService.thank(completionId),
    refresh: ["life"],
    message: "Thank you sent",
  });
