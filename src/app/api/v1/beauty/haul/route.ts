import { addHaul } from "@/features/beauty/server/resources";
import { haulBody } from "@/features/beauty/validation";
import { created, defineRoute } from "@/server/route";

/** Everything from one shopping trip, saved at once. */
export const POST = defineRoute(
  { name: "beauty.haul", auth: "household", body: haulBody },
  async ({ household, body }) => created(await addHaul(household, body)),
);
