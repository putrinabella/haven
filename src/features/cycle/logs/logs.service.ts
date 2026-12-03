import { resourceClient } from "@/shared/service/resourceClient";
import type { DayLog } from "./logs.types";

/** REST client for /cycle/logs/{day}: one log per day, written whole. */
export const logsService = {
  save: (day: string, body: Partial<DayLog>) =>
    resourceClient.send<DayLog>(
      "PUT",
      `/cycle/logs/${encodeURIComponent(day)}`,
      body,
    ),
};
