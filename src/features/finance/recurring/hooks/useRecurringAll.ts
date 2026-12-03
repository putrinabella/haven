"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { recurringService } from "../recurring.service";

export function useRecurringAll() {
  return useBaseAll({
    queryKey: queryKeys.finance.recurring.list(),
    fetcher: () => recurringService.getAll(),
  });
}
