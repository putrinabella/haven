"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { incomePlansService } from "../income-plans.service";

export const useIncomePlansReceive = () =>
  useBaseAction({
    mutationFn: ({ id, body }: { id: string; body: unknown }) =>
      incomePlansService.receive(id, body),
    refresh: ["finance", "life"],
    message: "Income recorded",
  });
