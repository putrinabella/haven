"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { accountsService } from "../accounts.service";

export function useAccountsAll() {
  return useBaseAll({
    queryKey: queryKeys.finance.accounts.list(),
    fetcher: () => accountsService.getAll(),
  });
}
