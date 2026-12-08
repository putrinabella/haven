"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { periodsService } from "../periods.service";
import type { PeriodsData } from "../periods.types";

/** Logged periods plus the cycle stats computed from them. */
export const usePeriodsAll = (enabled = true) =>
  useBaseAll({
    queryKey: queryKeys.cycle.periods.list(),
    fetcher: () => periodsService.getAll<PeriodsData>(),
    enabled,
  });
