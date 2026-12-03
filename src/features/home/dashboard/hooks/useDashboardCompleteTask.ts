"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { tasksService } from "@/features/life/tasks/tasks.service";
import { useRefresh } from "@/shared/hooks/core/use-refresh";
import { useToday } from "@/shared/hooks/use-today";
import type { HomeData } from "../dashboard.types";

/** Ticks a task off from the Home snapshot (optimistic: it disappears at once). */
export function useDashboardCompleteTask() {
  const qc = useQueryClient();
  const { today } = useToday();
  const refresh = useRefresh(["life"]);
  const key = queryKeys.home.dashboard.list({ today });
  return useMutation({
    mutationFn: (id: string) =>
      tasksService.update(id, { completedAt: new Date().toISOString() }),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<HomeData>(key);
      if (prev)
        qc.setQueryData<HomeData>(key, {
          ...prev,
          tasks: prev.tasks.filter((task) => task.id !== id),
        });
      return { prev };
    },
    onError: (_e, _id, ctx) => ctx?.prev && qc.setQueryData(key, ctx.prev),
    onSettled: refresh,
  });
}
