"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/shared/layout/Toast";
import { useBaseAction } from "./use-base-action";
import { useRefresh } from "./use-refresh";

/**
 * Changes one row of a cached list on screen first (an instant tick), then saves it. On failure the
 * list is reloaded and the error is rethrown, so the toast says why the tick came back.
 *
 *   const toggle = useTasksToggle();
 *   toggle(task.id, { completedAt: now }, "Done!");
 */
export function useBaseOptimistic<T extends { id: string }>({
  queryKey,
  update,
  refresh = [],
}: {
  queryKey: readonly unknown[];
  update: (id: string, patch: Partial<T>) => Promise<unknown>;
  refresh?: readonly string[];
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const reload = useRefresh(refresh);
  const save = useBaseAction({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<T> }) =>
      update(id, patch),
    refresh,
    message: null,
  });
  return async (id: string, patch: Partial<T>, message?: string | null) => {
    // A poll in flight (the live buy list) must not overwrite the tick before it is saved.
    await qc.cancelQueries({ queryKey });
    qc.setQueryData<T[]>(queryKey, (rows) =>
      rows?.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    );
    try {
      await save({ id, patch });
      if (message) toast(message);
    } catch (e) {
      reload();
      throw e;
    }
  };
}
