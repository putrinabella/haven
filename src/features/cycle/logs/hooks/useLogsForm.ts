"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { logsService } from "../logs.service";
import type { DayLog } from "../logs.types";

/** Saves the flow, mood, symptoms and note of one day. No toast: the editor shows "Saved" itself. */
export const useLogsForm = () =>
  useBaseAction({
    mutationFn: ({ day, body }: { day: string; body: Partial<DayLog> }) =>
      logsService.save(day, body),
    refresh: ["cycle", "calendar"],
    message: null,
  });
