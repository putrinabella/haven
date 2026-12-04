"use client";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False on the server and while React hydrates server HTML; true afterwards, and on any later
 * client-only mount (navigation), which renders the client value straight away.
 */
export const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/** The fields of a query result that differ between "nothing loaded" and "data in the cache". */
type QueryShape = {
  data: unknown;
  status: string;
  fetchStatus: string;
};

/**
 * A query result exactly as the server rendered it (no data yet) while hydrating, the real one after.
 *
 * The server never has data, but the browser may already hold some when a part of the page hydrates:
 * the offline copy restored from localStorage, or a response that came back while a streamed
 * <Suspense> part (the whole app shell, behind the auth check) was still on its way. Rendering that
 * data during hydration does not match the server HTML, and React then throws the HTML away
 * ("Hydration failed", error #418). React re-renders with the real result right after hydrating.
 */
export function useHydrationSafe<R extends QueryShape>(
  result: R,
  enabled: boolean,
): R {
  const hydrated = useHydrated();
  if (hydrated) return result;
  return {
    ...result,
    data: undefined,
    error: null,
    status: "pending",
    fetchStatus: enabled ? "fetching" : "idle",
    isPending: true,
    isSuccess: false,
    isError: false,
    isLoading: enabled,
    isFetching: enabled,
    isRefetching: false,
    isFetched: false,
    isFetchedAfterMount: false,
    isPlaceholderData: false,
    isStale: true,
    dataUpdatedAt: 0,
    hasNextPage: false,
    hasPreviousPage: false,
    isFetchingNextPage: false,
    isFetchingPreviousPage: false,
  };
}
