import { resourceClient } from "@/shared/service/resourceClient";

/** REST client for /households: creating one and picking which one the whole app works on. */
export const householdsService = {
  create: (name: string) =>
    resourceClient.send<{ id: string }>("POST", "/households", { name }),
  setActive: (householdId: string) =>
    resourceClient.send("PUT", "/households/active", { householdId }),
  /** Starter accounts, categories and pockets in the user's language. */
  seedDefaults: (body: { language: string; currency: string }) =>
    resourceClient.send("POST", "/onboarding/defaults", body),
};
