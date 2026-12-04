import { resourceClient } from "@/shared/service/resourceClient";
import type { PurgeResult } from "./households.types";

/** REST client for /households: creating one and picking which one the whole app works on. */
export const householdsService = {
  create: (name: string) =>
    resourceClient.send<{ id: string }>("POST", "/households", { name }),
  setActive: (householdId: string) =>
    resourceClient.send("PUT", "/households/active", { householdId }),
  /**
   * Owner only, irreversible: erases everything this household has deleted (the trash). Rows still
   * used by something live are kept and listed in `blocked`.
   */
  purgeDeleted: (householdId: string) =>
    resourceClient.send<PurgeResult>(
      "POST",
      `/households/${encodeURIComponent(householdId)}/purge-deleted`,
      {},
    ),
  /** Starter accounts, categories and pockets in the user's language. */
  seedDefaults: (body: { language: string; currency: string }) =>
    resourceClient.send("POST", "/onboarding/defaults", body),
};
