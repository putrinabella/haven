"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { billsService } from "../bills.service";

export const useBillsPay = () =>
  useBaseAction({
    mutationFn: ({ id, body }: { id: string; body: unknown }) =>
      billsService.pay(id, body),
    refresh: ["finance", "life"],
    message: "Bill paid",
  });
