"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { tasksService } from "../tasks.service";

export function useTasksAll() {
  return useBaseAll({
    queryKey: queryKeys.life.tasks.list(),
    fetcher: () => tasksService.getAll(),
  });
}
