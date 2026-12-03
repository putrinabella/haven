"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { calendarItemsService, type CalendarRange } from "../items.service";

/** One month of entries; the previous month stays on screen while the next loads. */
export const useCalendarItemsAll = (range: CalendarRange) =>
  useBaseAll({
    queryKey: queryKeys.calendar.items.list(range),
    fetcher: () => calendarItemsService.getAll(range),
    keepPrevious: true,
  });
