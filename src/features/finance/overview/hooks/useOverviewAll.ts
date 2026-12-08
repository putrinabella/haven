"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { overviewService } from "../overview.service";

export function useOverviewAll() {
  const { today, tz } = useToday();
  return useBaseAll({
    queryKey: queryKeys.finance.overview.list({ today, tz }),
    fetcher: () => overviewService.get({ today, tz }),
  });
}
