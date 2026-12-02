import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { foodPantryItems as pa } from "@/features/food/schema";
import { usedUpBody } from "@/features/food/validation";
import { addToBuyList } from "@/features/life/server/buy-list";
import { recordActivity } from "@/server/activity";
import { NotFoundError } from "@/server/errors";
import { defineRoute } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/** "Used up": takes the item out of the pantry (claimed atomically, so a double tap is harmless) and adds it to the buy list. */
export const POST = defineRoute(
  { name: "food.pantry.usedUp", auth: "household", params: idParam, body: usedUpBody },
  async ({ household, params, body }) => {
    const [item] = await db
      .update(pa)
      .set(softDeleteValues(household))
      .where(and(forHousehold(pa, household.householdId), eq(pa.id, params.id)))
      .returning({ name: pa.name });
    if (!item) throw new NotFoundError("Pantry item not found");
    const res = body.addToBuyList ? await addToBuyList(household, [{ name: item.name }]) : { added: [], skipped: [] };
    await recordActivity(household, {
      kind: "food.pantry.usedUp", title: body.addToBuyList ? `${item.name} used up, added to the buy list` : `${item.name} used up`, iconSlug: "basket",
    });
    return { name: item.name, addedToBuyList: res.added.length > 0 };
  },
);
