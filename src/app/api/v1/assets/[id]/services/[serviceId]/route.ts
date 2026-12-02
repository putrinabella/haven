import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { assetServices as sv } from "@/features/assets/schema";
import { serviceColumns } from "@/features/assets/server/assets";
import { serviceParams, serviceUpdate } from "@/features/assets/validation";
import { financeTransactions } from "@/features/finance/schema";
import { NotFoundError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

const where = (householdId: string, p: { id: string; serviceId: string }) =>
  and(forHousehold(sv, householdId), eq(sv.id, p.serviceId), eq(sv.assetId, p.id));

async function find(householdId: string, p: { id: string; serviceId: string }) {
  const [row] = await db.select(serviceColumns()).from(sv).where(where(householdId, p)).limit(1);
  if (!row) throw new NotFoundError("Service record not found");
  return row;
}

/** Edits the record only; a recorded expense is edited in Finance. */
export const PATCH = defineRoute({ name: "assets.services.update", auth: "household", params: serviceParams, body: serviceUpdate }, async ({ household, params, body }) => {
  await find(household.householdId, params);
  await db.update(sv).set(body).where(where(household.householdId, params));
  return find(household.householdId, params);
});

/** Removes the record and the expense it recorded (one batch). */
export const DELETE = defineRoute({ name: "assets.services.delete", auth: "household", params: serviceParams }, async ({ household, params }) => {
  const row = await find(household.householdId, params);
  const gone = softDeleteValues(household);
  const hid = household.householdId;
  await db.batch([
    db.update(sv).set(gone).where(where(hid, params)),
    ...(row.transactionId
      ? [db.update(financeTransactions).set(gone).where(and(forHousehold(financeTransactions, hid), eq(financeTransactions.id, row.transactionId)))]
      : []),
  ] as never);
  return noContent();
});
