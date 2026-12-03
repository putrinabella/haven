"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { intimacyService } from "../intimacy.service";

/** The last 90 days. */
export function useIntimacyAll(enabled = true) {
  const { today } = useToday();
  const from = new Date(`${today}T00:00:00`);
  from.setDate(from.getDate() - 90);
  const params = { from: from.toLocaleDateString("en-CA"), to: today };
  return useBaseAll({
    queryKey: queryKeys.cycle.intimacy.list(params),
    fetcher: () => intimacyService.getAll(params),
    enabled,
  });
}
