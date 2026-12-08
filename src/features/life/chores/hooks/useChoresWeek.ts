"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { choresService } from "../chores.service";

/** What got done between two days, and which chores each member did. */
export const useChoresWeek = (from: string, to: string) =>
  useBaseAll({
    queryKey: queryKeys.life.chores.custom("week", { from, to }),
    fetcher: () => choresService.week(from, to),
  });
