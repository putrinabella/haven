"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { choresService } from "../chores.service";

/** Points per person between two days, and whose turn is fairest next. */
export const useChoresBalance = (from: string, to: string) =>
  useBaseAll({
    queryKey: queryKeys.life.chores.custom("balance", { from, to }),
    fetcher: () => choresService.balance(from, to),
  });
