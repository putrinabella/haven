import { z } from "zod";
import { defineRoute } from "@/server/route";
import { TRASH } from "@/server/trash";
import { UNDOABLE } from "@/shared/utils/undo";

const body = z.object({ path: z.enum(UNDOABLE), id: z.uuid() });

/** Undo a delete from the last few minutes ("Dihapus · Batal"). Returns the restored row. */
export const POST = defineRoute({ name: "restore", auth: "household", body }, ({ household, body }) =>
  TRASH[body.path].restore({ householdId: household.householdId, userId: household.userId }, body.id),
);
