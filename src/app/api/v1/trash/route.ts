import { defineRoute } from "@/server/route";
import { listTrash } from "@/server/trash";

/** Everything deleted in this household that is still in the trash (and visible to this member), newest first. */
export const GET = defineRoute({ name: "trash.list", auth: "household" }, ({ household }) =>
  listTrash({ householdId: household.householdId, userId: household.userId }),
);
