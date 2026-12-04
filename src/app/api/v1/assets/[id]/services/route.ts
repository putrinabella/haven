import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { assetServices } from "@/features/assets/schema";
import { expenseInsert } from "@/features/finance/server/expense";
import { getAsset, listServices, serviceColumns } from "@/features/assets/server/assets";
import { serviceCreate } from "@/features/assets/validation";
import { recordActivity } from "@/server/activity";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

export const GET = defineRoute({ name: "assets.services.list", auth: "household", params: idParam }, async ({ household, params }) => {
  await getAsset(household.householdId, params.id);
  return listServices(household.householdId, params.id);
});

/** Logs a service; optionally records its cost as an expense in the same batch. */
export const POST = defineRoute({ name: "assets.services.create", auth: "household", params: idParam, body: serviceCreate }, async ({ household, params, body }) => {
  const asset = await getAsset(household.householdId, params.id);
  const { expense, tz, ...fields } = body;
  const tx = expense ? await expenseInsert(household, expense, fields.cost!, `Service: ${asset.name}`, fields.servicedOn, tz) : null;
  const id = crypto.randomUUID();
  const insert = db.insert(assetServices).values({
    ...fields, id, assetId: asset.id, householdId: household.householdId, createdBy: household.userId, transactionId: tx?.id ?? null,
  });
  if (tx) await db.batch([tx.op, insert] as never);
  else await insert;
  await recordActivity(household, { kind: "assets.serviced", title: `${asset.name} serviced`, iconSlug: "wrench", entityType: "assets", entityId: asset.id });
  const [row] = await db.select(serviceColumns()).from(assetServices).where(and(forHousehold(assetServices, household.householdId), eq(assetServices.id, id)));
  return created(row);
});
