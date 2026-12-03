"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { incomePlansService } from "../income-plans.service";

export function useIncomePlansAll() {
  const { today, tz } = useToday();
  return useBaseAll({
    queryKey: queryKeys.finance.incomePlans.list({ today, tz }),
    fetcher: () => incomePlansService.getAll({ today, tz }),
  });
}
