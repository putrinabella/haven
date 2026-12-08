"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { goalsService } from "../goals.service";

export const useGoalsContribute = () =>
  useBaseAction({
    mutationFn: ({ id, body }: { id: string; body: unknown }) =>
      goalsService.contribute(id, body),
    refresh: ["finance", "life"],
    message: "Savings topped up",
  });
