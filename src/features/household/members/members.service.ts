import { resourceClient } from "@/shared/service/resourceClient";
import type { Member } from "./members.types";

/** REST client for /households/{id}/members. */
export const membersService = {
  getAll: (householdId: string) =>
    resourceClient.get<Member[]>(
      `/households/${encodeURIComponent(householdId)}/members`,
    ),
};
