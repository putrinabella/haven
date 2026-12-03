"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { pocketsService } from "../pockets.service";

export function usePocketsAll() {
  return useBaseAll({
    queryKey: queryKeys.finance.pockets.list(),
    fetcher: () => pocketsService.getAll(),
  });
}
