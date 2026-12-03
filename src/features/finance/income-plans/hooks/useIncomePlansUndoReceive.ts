"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { incomePlansService } from "../income-plans.service";

export const useIncomePlansUndoReceive = () =>
  useBaseAction({
    mutationFn: ({ id, receiptId }: { id: string; receiptId: string }) =>
      incomePlansService.undoReceive(id, receiptId),
    refresh: ["finance", "life"],
    message: "Receipt cancelled",
  });
