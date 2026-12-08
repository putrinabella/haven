"use client";
import type { Paginated, PaginatedParams } from "@/shared/types/common";
import { useBaseAll } from "./use-base-all";

/** One page of a paginated endpoint; the previous page stays on screen while the next loads. */
export function useBaseList<T, P extends PaginatedParams = PaginatedParams>({
  queryKey,
  fetcher,
  params,
  enabled = true,
}: {
  queryKey: readonly unknown[];
  fetcher: (params: P) => Promise<Paginated<T>>;
  params: P;
  enabled?: boolean;
}) {
  return useBaseAll({
    queryKey,
    fetcher: () => fetcher(params),
    enabled,
    keepPrevious: true,
  });
}
