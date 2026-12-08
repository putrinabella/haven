"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseOptimistic } from "@/shared/hooks/core/use-base-optimistic";
import { tasksService } from "../tasks.service";
import type { Task } from "../tasks.types";

/** Tick a to-do on and off instantly. */
export const useTasksToggle = () =>
  useBaseOptimistic<Task>({
    queryKey: queryKeys.life.tasks.list(),
    update: tasksService.update,
    refresh: ["life", "food"],
  });
