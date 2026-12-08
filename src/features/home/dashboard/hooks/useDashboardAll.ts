"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { dashboardService } from "../dashboard.service";

export function useDashboardAll() {
  const { today, tz } = useToday();
  return useBaseAll({
    queryKey: queryKeys.home.dashboard.list({ today }),
    fetcher: () => dashboardService.get({ today, tz }),
  });
}
