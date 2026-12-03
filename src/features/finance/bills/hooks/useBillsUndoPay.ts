"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { billsService } from "../bills.service";

export const useBillsUndoPay = () =>
  useBaseAction({
    mutationFn: ({ id, paymentId }: { id: string; paymentId: string }) =>
      billsService.undoPay(id, paymentId),
    refresh: ["finance", "life"],
    message: "Payment cancelled",
  });
