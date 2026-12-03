"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { billsService } from "../bills.service";
import type { BillList } from "../bills.types";

export function useBillsAll(month?: string) {
  const { today, tz } = useToday();
  const params = { today, tz, ...(month ? { month } : {}) };
  return useBaseAll({
    queryKey: queryKeys.finance.bills.list(params),
    fetcher: () => billsService.getAll<BillList>(params),
  });
}
