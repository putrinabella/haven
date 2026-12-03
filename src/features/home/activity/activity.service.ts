import { resourceClient } from "@/shared/service/resourceClient";
import type { ActivityCursor, ActivityEntry } from "./activity.types";

/** REST client for /activity, newest first, paged by the last entry seen. */
export const activityService = {
  getPage: (limit: number, after: ActivityCursor | null) =>
    resourceClient.get<ActivityEntry[]>("/activity", {
      limit,
      ...(after ? { before: after.createdAt, beforeId: after.id } : {}),
    }),
};
