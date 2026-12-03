"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import type { Paginated } from "@/shared/types/common";
import { logsService } from "../logs.service";
import type { FoodLog } from "../logs.types";

/** The newest `size` logs ("Show more" grows it). */
export const useLogsAll = (size: number) =>
  useBaseAll({
    queryKey: queryKeys.food.logs.list({ size }),
    fetcher: () => logsService.getAll<Paginated<FoodLog>>({ size }),
    keepPrevious: true,
  });
