"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { tasksService } from "../tasks.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useTasksDelete = () =>
  useBaseDelete({ service: tasksService, refresh: ["life", "food"] });
