"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { assetsService } from "../assets.service";

/** Loads only while `id` is set (the detail sheet is open). */
export function useAssetsDetail(id: string | undefined) {
  const { today } = useToday();
  return useBaseAll({
    queryKey: queryKeys.assets.assets.detail(id ?? ""),
    fetcher: () => assetsService.detail(id!, today),
    enabled: !!id,
  });
}
