"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { categoriesService } from "../categories.service";

export function useCategoriesAll() {
  return useBaseAll({
    queryKey: queryKeys.finance.categories.list(),
    fetcher: () => categoriesService.getAll(),
  });
}
