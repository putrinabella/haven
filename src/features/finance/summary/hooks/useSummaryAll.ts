"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { monthRange } from "../../utils/monthRange";
import { summaryService } from "../summary.service";

/** One month ("2026-05") of totals and budgets. */
export const useSummaryAll = (month: string) =>
  useBaseAll({
    queryKey: queryKeys.finance.summary.list({ month }),
    fetcher: () => summaryService.get(monthRange(month)),
  });
