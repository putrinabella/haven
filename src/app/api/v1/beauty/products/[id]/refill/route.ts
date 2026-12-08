import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  beautyProducts as p,
  beautyProductUnits as u,
} from "@/features/beauty/schema";
import {
  addStock,
  productColumns,
  unitColumns,
} from "@/features/beauty/server/resources";
import { addStockBody, closeUnitBody } from "@/features/beauty/validation";
import { NotFoundError } from "@/server/errors";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/** "Add stock": `quantity` new units (backups unless `status` is opened). Returns the product and units. */
export const POST = defineRoute(
  {
    name: "beauty.products.refill",
    auth: "household",
    params: idParam,
    body: addStockBody,
  },
  async ({ household, params, body }) =>
    created(await addStock(household, params.id, body)),
);

export const PATCH = defineRoute(
  {
    name: "beauty.products.closeUnit",
    auth: "household",
    params: idParam,
    body: closeUnitBody,
  },
  async ({ household, params, body }) => {
    const [openedUnit] = await db
      .select({ id: u.id, productId: u.productId })
      .from(u)
      .where(
        and(
          forHousehold(u, household.householdId),
          eq(u.productId, params.id),
          eq(u.status, "opened"),
        ),
      )
      .orderBy(asc(u.openedDate), asc(u.createdAt))
      .limit(1);

    if (!openedUnit)
      throw new NotFoundError("No opened unit found for this product");

    await db
      .update(u)
      .set({ status: body.status, closedOn: body.closedOn ?? sql`current_date` })
      .where(
        and(forHousehold(u, household.householdId), eq(u.id, openedUnit.id)),
      );

    const [productOut] = await db
      .select(productColumns())
      .from(p)
      .where(
        and(
          forHousehold(p, household.householdId),
          eq(p.id, openedUnit.productId),
        ),
      );

    const [unitOut] = await db
      .select(unitColumns())
      .from(u)
      .where(
        and(forHousehold(u, household.householdId), eq(u.id, openedUnit.id)),
      );

    return { product: productOut, unit: unitOut };
  },
);
