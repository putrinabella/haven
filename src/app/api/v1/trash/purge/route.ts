import { z } from "zod";
import { noContent, defineRoute } from "@/server/route";
import { TRASH } from "@/server/trash";
import { UNDOABLE } from "@/shared/utils/undo";

const body = z.object({ path: z.enum(UNDOABLE), id: z.uuid() });

/**
 * Erases one thing in the trash for good. Owner only, irreversible. 404 when it is not in the trash,
 * 409 while something live still uses it.
 */
export const POST = defineRoute(
  { name: "trash.purge", auth: "household", minRole: "owner", body, rateLimit: { limit: 120, windowSeconds: 3600 } },
  async ({ household, body }) => {
    await TRASH[body.path].purgeOne({ householdId: household.householdId, userId: household.userId }, body.id);
    return noContent();
  },
);
