"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { assetsService } from "../assets.service";

/** Every asset plus the totals (value, warranties, services due). */
export function useAssetsAll() {
  const { today, tz } = useToday();
  return useBaseAll({
    queryKey: queryKeys.assets.assets.list({ today, tz }),
    fetcher: () => assetsService.list({ today, tz }),
  });
}
