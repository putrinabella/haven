"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { eventsService } from "../events.service";

export function useEventsAll() {
  return useBaseAll({
    queryKey: queryKeys.life.events.list(),
    fetcher: () => eventsService.getAll(),
  });
}
