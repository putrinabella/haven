import { resourceClient } from "@/shared/service/resourceClient";
import type { TodayData } from "./today.types";

/** REST client for /cycle/today: the phase, forecast, care list and today's log. */
export const todayService = {
  get: (today: string) =>
    resourceClient.get<TodayData>("/cycle/today", { today }),
};
