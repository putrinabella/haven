"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { storesService } from "../stores.service";

export function useStoresAll() {
  return useBaseAll({
    queryKey: queryKeys.beauty.stores.list(),
    fetcher: () => storesService.getAll(),
  });
}
