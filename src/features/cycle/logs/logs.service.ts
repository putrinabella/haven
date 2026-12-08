import { resourceClient } from "@/shared/service/resourceClient";
import type { DayLog, DayLogRow } from "./logs.types";

/** REST client for /cycle/logs: one log per day, written whole. */
export const logsService = {
  list: (from: string, to: string) =>
    resourceClient.get<DayLogRow[]>("/cycle/logs", { from, to }),
  save: (day: string, body: Partial<DayLog>) =>
    resourceClient.send<DayLog>(
      "PUT",
      `/cycle/logs/${encodeURIComponent(day)}`,
      body,
    ),
};
