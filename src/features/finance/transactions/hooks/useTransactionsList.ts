"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseList } from "@/shared/hooks/core/use-base-list";
import type { PaginatedParams } from "@/shared/types/common";
import { transactionsService } from "../transactions.service";

/** One page of transactions, newest first. */
export const useTransactionsList = (params: PaginatedParams, enabled = true) =>
  useBaseList({
    queryKey: queryKeys.finance.transactions.list(params),
    fetcher: (p) => transactionsService.getPaginated(p),
    params,
    enabled,
  });
