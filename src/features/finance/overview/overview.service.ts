import { resourceClient } from "@/shared/service/resourceClient";
import type { MoneyOverview } from "./overview.types";

/** REST client for /finance/overview: "our money" this month. */
export const overviewService = {
  get: (params: { today: string; tz: string }) =>
    resourceClient.get<MoneyOverview>("/finance/overview", params),
};
