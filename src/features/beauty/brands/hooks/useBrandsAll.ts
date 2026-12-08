"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { brandsService } from "../brands.service";

export function useBrandsAll() {
  return useBaseAll({
    queryKey: queryKeys.beauty.brands.list(),
    fetcher: () => brandsService.getAll(),
  });
}
