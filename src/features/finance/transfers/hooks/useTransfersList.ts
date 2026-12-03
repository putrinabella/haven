"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseList } from "@/shared/hooks/core/use-base-list";
import type { PaginatedParams } from "@/shared/types/common";
import { transfersService } from "../transfers.service";

/** One page of transfers, newest first. */
export const useTransfersList = (params: PaginatedParams, enabled = true) =>
  useBaseList({
    queryKey: queryKeys.finance.transfers.list(params),
    fetcher: (p) => transfersService.getPaginated(p),
    params,
    enabled,
  });
