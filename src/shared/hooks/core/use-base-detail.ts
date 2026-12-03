"use client";
import { useBaseAll } from "./use-base-all";

/** One row by id; waits until there is an id. `data` is null when the row does not exist. */
export function useBaseDetail<T>({
  id,
  queryKey,
  fetcher,
}: {
  id?: string | null;
  queryKey: readonly unknown[];
  fetcher: (id: string) => Promise<T | null>;
}) {
  return useBaseAll({
    queryKey,
    fetcher: () => fetcher(id as string),
    enabled: Boolean(id),
  });
}
