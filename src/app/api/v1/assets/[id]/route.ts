import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, assetServices } from "@/features/assets/schema";
import { describeAsset, getAsset, listServices, serviceTotal } from "@/features/assets/server/assets";
import { assetGetQuery, assetUpdate } from "@/features/assets/validation";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/** One asset with its service history and total spent on it. */
export const GET = defineRoute({ name: "assets.get", auth: "household", params: idParam, query: assetGetQuery }, async ({ household, params, query }) => {
  const asset = await getAsset(household.householdId, params.id);
  const services = await listServices(household.householdId, asset.id);
  return { ...describeAsset(asset, query.today), services, serviceCount: services.length, serviceCost: serviceTotal(services) };
});

export const PATCH = defineRoute({ name: "assets.update", auth: "household", params: idParam, body: assetUpdate }, async ({ household, params, body }) => {
  await getAsset(household.householdId, params.id);
  await db.update(assets).set(body).where(and(forHousehold(assets, household.householdId), eq(assets.id, params.id)));
  return describeAsset(await getAsset(household.householdId, params.id));
});

/** Soft delete with its service history (recorded expenses stay in Finance). The label number is not reused. */
export const DELETE = defineRoute({ name: "assets.delete", auth: "household", params: idParam }, async ({ household, params }) => {
  await getAsset(household.householdId, params.id);
  const gone = softDeleteValues(household);
  const hid = household.householdId;
  await db.batch([
    db.update(assetServices).set(gone).where(and(forHousehold(assetServices, hid), eq(assetServices.assetId, params.id))),
    db.update(assets).set(gone).where(and(forHousehold(assets, hid), eq(assets.id, params.id))),
  ]);
  return noContent();
});
