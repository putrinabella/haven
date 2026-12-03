"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { categoriesService } from "../categories.service";

export const useCategoriesAll = () =>
  useBaseAll({
    queryKey: queryKeys.beauty.categories.list(),
    fetcher: () => categoriesService.getAll(),
  });
