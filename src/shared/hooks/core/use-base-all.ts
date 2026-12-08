"use client";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useHydrationSafe } from "./use-hydration-safe";

export interface UseBaseAllProps<T> {
  queryKey: readonly unknown[];
  fetcher: () => Promise<T>;
  enabled?: boolean;
  /** Keep showing the previous result while new params load (filters, month switch). */
  keepPrevious?: boolean;
  /** Poll every N ms while the page is visible, and refetch when it comes back into view. */
  live?: number;
  staleTime?: number;
}

/**
 * Reads one endpoint: a collection, a summary object, anything. Returns the TanStack query, so
 * screens get data / isLoading / isError / refetch and can pass it straight to <QueryView>.
 * Errors are shown in place by QueryView, never as a popup.
 */
export function useBaseAll<T>({
  queryKey,
  fetcher,
  enabled = true,
  keepPrevious = false,
  live,
  staleTime,
}: UseBaseAllProps<T>) {
  const query = useQuery({
    queryKey,
    queryFn: fetcher,
    enabled,
    staleTime: live ? 0 : staleTime,
    placeholderData: keepPrevious ? keepPreviousData : undefined,
    refetchInterval: live,
    refetchOnWindowFocus: live ? true : undefined,
  });
  return useHydrationSafe(query, enabled);
}
