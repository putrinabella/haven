"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseDetail } from "@/shared/hooks/core/use-base-detail";
import { useToday } from "@/shared/hooks/use-today";
import { assetsService } from "../assets.service";

/** Loads only while `id` is set (the detail sheet is open). */
export function useAssetsDetail(id: string | undefined) {
  const { today } = useToday();
  return useBaseDetail({
    id,
    queryKey: queryKeys.assets.assets.detail(id ?? ""),
    fetcher: (assetId) => assetsService.detail(assetId, today),
  });
}
