import { resourceClient } from "@/shared/service/resourceClient";
import type { Summary } from "./summary.types";

/** REST client for /finance/summary: totals, balances, spending per category and budgets. */
export const summaryService = {
  get: (range: { from: string; to: string }) =>
    resourceClient.get<Summary>("/finance/summary", range),
};
