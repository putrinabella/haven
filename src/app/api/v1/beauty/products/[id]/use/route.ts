import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  beautyProducts as p,
  beautyProductUnits as u,
} from "@/features/beauty/schema";
import {
  productColumns,
  unitColumns,
} from "@/features/beauty/server/resources";
import { openUnitBody } from "@/features/beauty/validation";
import { NotFoundError } from "@/server/errors";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

export const POST = defineRoute(
  {
    name: "beauty.products.use",
    auth: "household",
    params: idParam,
    body: openUnitBody,
  },
  async ({ household, params, body }) => {
    const [product] = await db
      .select({
        id: p.id,
        defaultPaoMonths: p.defaultPaoMonths,
        defaultPrice: p.defaultPrice,
      })
      .from(p)
      .where(and(forHousehold(p, household.householdId), eq(p.id, params.id)));

    if (!product) throw new NotFoundError("Product not found");

    const openedDateSql = body.openedDate
      ? sql`${body.openedDate}::date`
      : sql`current_date`;
    const paoMonths = body.paoMonths ?? product.defaultPaoMonths ?? null;

    const [backupUnit] = await db
      .select({ id: u.id, paoMonths: u.paoMonths })
      .from(u)
      .where(
        and(
          forHousehold(u, household.householdId),
          eq(u.productId, product.id),
          eq(u.status, "backup"),
        ),
      )
      // The one that expires first (no date last), then the oldest.
      .orderBy(sql`${u.expiryDate} asc nulls last`, asc(u.createdAt))
      .limit(1);

    let activeUnitId: string;

    if (backupUnit) {
      const [updated] = await db
        .update(u)
        .set({
          status: "opened",
          openedDate: openedDateSql,
          paoMonths: paoMonths ?? backupUnit.paoMonths,
        })
        .where(
          and(forHousehold(u, household.householdId), eq(u.id, backupUnit.id)),
        )
        .returning({ id: u.id });
      activeUnitId = updated.id;
    } else {
      activeUnitId = crypto.randomUUID();
      await db.insert(u).values({
        id: activeUnitId,
        householdId: household.householdId,
        createdBy: household.userId,
        productId: product.id,
        status: "opened",
        openedDate: openedDateSql,
        paoMonths,
        price: product.defaultPrice,
      });
    }

    const [productOut] = await db
      .select(productColumns())
      .from(p)
      .where(and(forHousehold(p, household.householdId), eq(p.id, product.id)));

    const [unitOut] = await db
      .select(unitColumns())
      .from(u)
      .where(
        and(forHousehold(u, household.householdId), eq(u.id, activeUnitId)),
      );

    return { product: productOut, openedUnit: unitOut };
  },
);
