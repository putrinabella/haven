import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  beautyProducts as p,
  beautyProductUnits as u,
} from "@/features/beauty/schema";
import {
  productColumns,
  unitColumns,
} from "@/features/beauty/server/resources";
import { closeUnitBody, unitCreate } from "@/features/beauty/validation";
import { NotFoundError } from "@/server/errors";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

const addUnitBody = unitCreate.omit({ productId: true });

export const POST = defineRoute(
  {
    name: "beauty.products.refill",
    auth: "household",
    params: idParam,
    body: addUnitBody,
  },
  async ({ household, params, body }) => {
    const [product] = await db
      .select({
        id: p.id,
        defaultPaoMonths: p.defaultPaoMonths,
        defaultPrice: p.defaultPrice,
        storeId: p.storeId,
      })
      .from(p)
      .where(and(forHousehold(p, household.householdId), eq(p.id, params.id)));

    if (!product) throw new NotFoundError("Product not found");

    const unitId = crypto.randomUUID();
    await db.insert(u).values({
      id: unitId,
      householdId: household.householdId,
      createdBy: household.userId,
      productId: product.id,
      status: body.status ?? "backup",
      purchaseDate: body.purchaseDate ?? null,
      expiryDate: body.expiryDate ?? null,
      openedDate: body.openedDate ?? null,
      paoMonths: body.paoMonths ?? product.defaultPaoMonths ?? null,
      price: body.price ?? product.defaultPrice,
      storeId: body.storeId ?? product.storeId,
    });

    const [productOut] = await db
      .select(productColumns())
      .from(p)
      .where(and(forHousehold(p, household.householdId), eq(p.id, product.id)));

    const [unitOut] = await db
      .select(unitColumns())
      .from(u)
      .where(and(forHousehold(u, household.householdId), eq(u.id, unitId)));

    return created({ product: productOut, unit: unitOut });
  },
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
      .set({ status: body.status })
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
