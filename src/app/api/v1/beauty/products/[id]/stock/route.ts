import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { beautyProducts as p } from "@/features/beauty/schema";
import { productColumns } from "@/features/beauty/server/resources";
import { stockBody } from "@/features/beauty/validation";
import { recordActivity } from "@/server/activity";
import { NotFoundError } from "@/server/errors";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/**
 * "-1" / "Restock": changes the unit count in one atomic UPDATE (never below 0). Restocking a product that
 * was used up or running low puts a fresh, full container in use.
 */
export const POST = defineRoute(
  { name: "beauty.products.stock", auth: "household", params: idParam, body: stockBody },
  async ({ household, params, body }) => {
    const restock = body.delta > 0;
    const [row] = await db
      .update(p)
      .set({
        quantity: sql`greatest(0, ${p.quantity} + ${body.delta})`,
        ...(restock
          ? { remainingPercent: sql`case when ${p.quantity} = 0 or ${p.remainingPercent} <= 25 then 100 else ${p.remainingPercent} end` }
          : {}),
      })
      .where(and(forHousehold(p, household.householdId), eq(p.id, params.id)))
      .returning({ id: p.id, name: p.name });
    if (!row) throw new NotFoundError("Product not found");
    if (restock) {
      await recordActivity(household, { kind: "beauty.products.restocked", title: `${row.name} restocked`, iconSlug: "package", entityType: "beauty.products", entityId: row.id });
    }
    const [out] = await db.select(productColumns()).from(p).where(eq(p.id, params.id));
    return out;
  },
);
