"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { tasksService } from "../tasks.service";

/** Create / update for <FormSheet>; refreshes life, food and Home. */
export const useTasksForm = () =>
  useBaseForm({ service: tasksService, refresh: ["life", "food"] });
