import { resourceClient } from "@/shared/service/resourceClient";
import type { HomeData } from "./dashboard.types";

/** REST client for /home: one call with everything the Home screen shows. */
export const dashboardService = {
  get: (params: { today: string; tz: string }) =>
    resourceClient.get<HomeData>("/home", params),
};
