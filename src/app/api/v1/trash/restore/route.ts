import { z } from "zod";
import { defineRoute } from "@/server/route";
import { TRASH } from "@/server/trash";
import { UNDOABLE } from "@/shared/utils/undo";

const body = z.object({ path: z.enum(UNDOABLE), id: z.uuid() });

/** Brings one thing back from the trash, however long ago it was deleted. Returns the restored row. */
export const POST = defineRoute({ name: "trash.restore", auth: "household", body }, ({ household, body }) =>
  TRASH[body.path].restore({ householdId: household.householdId, userId: household.userId }, body.id, { anyAge: true }),
);
