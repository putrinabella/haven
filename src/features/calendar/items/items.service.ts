import { resourceClient } from "@/shared/service/resourceClient";
import type { CalendarItem } from "./items.types";

export interface CalendarRange {
  from: string;
  to: string;
  today: string;
  tz: string;
}

/** REST client for /calendar: everything dated across modules, for one range of days. */
export const calendarItemsService = {
  getAll: (range: CalendarRange) =>
    resourceClient.get<{ items: CalendarItem[] }>("/calendar", { ...range }),
};
