import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  beautyProducts as p,
  beautyProductUnits as u,
  beautyWishlist as w,
} from "@/features/beauty/schema";
import {
  productColumns,
  unitColumns,
} from "@/features/beauty/server/resources";
import { moveToShelfBody } from "@/features/beauty/validation";
import { NotFoundError } from "@/server/errors";
import { created, defineRoute } from "@/server/route";
import {
  forHousehold,
  restoreValues,
  softDeleteValues,
} from "@/server/soft-delete";
import { idParam } from "@/server/validation";

export const POST = defineRoute(
  {
    name: "beauty.wishlist.moveToShelf",
    auth: "household",
    params: idParam,
    body: moveToShelfBody,
  },
  async ({ household, params, body }) => {
    const [wish] = await db
      .update(w)
      .set(softDeleteValues(household))
      .where(and(forHousehold(w, household.householdId), eq(w.id, params.id)))
      .returning();

    if (!wish) throw new NotFoundError("Wishlist item not found");

    const productId = crypto.randomUUID();
    const unitId = crypto.randomUUID();
    const status = body.status ?? "backup";
    const paoMonths = body.paoMonths ?? null;
    const price = body.price ?? wish.estimatedPrice;
    const openedDateSql =
      status === "opened"
        ? body.openedDate
          ? sql`${body.openedDate}::date`
          : sql`current_date`
        : null;

    try {
      await db.insert(p).values({
        id: productId,
        householdId: household.householdId,
        createdBy: household.userId,
        barcode: body.barcode ?? wish.barcode ?? null,
        brand: wish.brand,
        name: wish.name,
        category: wish.category,
        defaultPaoMonths: paoMonths,
        defaultPrice: price,
        rating: null,
        storeId: wish.storeId,
        minStock: body.minStock ?? 1,
        note: wish.note,
      });

      await db.insert(u).values({
        id: unitId,
        householdId: household.householdId,
        createdBy: household.userId,
        productId,
        status,
        openedDate: openedDateSql,
        paoMonths,
        price,
        storeId: wish.storeId,
      });
    } catch (e) {
      await db.delete(u).where(eq(u.id, unitId));
      await db.delete(p).where(eq(p.id, productId));
      await db.update(w).set(restoreValues()).where(eq(w.id, wish.id));
      throw e;
    }

    const [productOut] = await db
      .select(productColumns())
      .from(p)
      .where(eq(p.id, productId));

    const [unitOut] = await db
      .select(unitColumns())
      .from(u)
      .where(eq(u.id, unitId));

    return created({ product: productOut, unit: unitOut });
  },
);
