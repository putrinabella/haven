"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { logsService } from "../logs.service";

/** The daily logs between two days (both included, at most a year apart). */
export const useLogsRange = (from: string, to: string, enabled = true) =>
  useBaseAll({
    queryKey: queryKeys.cycle.logs.list({ from, to }),
    fetcher: () => logsService.list(from, to),
    enabled,
  });
