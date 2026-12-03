"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { todayService } from "../today.service";

export function useTodayAll(enabled: boolean) {
  const { today } = useToday();
  return useBaseAll({
    queryKey: queryKeys.cycle.today.list({ today }),
    fetcher: () => todayService.get(today),
    enabled,
  });
}
