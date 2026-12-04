import "server-only";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeTransactions } from "@/features/finance/schema";
import { validateTransactionRefs, type Viewer } from "@/features/finance/server/resources";
import { zonedDayToInstant } from "@/server/date-core";
import { NotFoundError } from "@/server/errors";
import { sumMoney } from "@/server/money-core";
import { forHousehold } from "@/server/soft-delete";
import { formatAssetCode, nextService, warranty } from "../assets-core";
import { assets as as_, assetServices as sv } from "../schema";
import { subquery } from "@/server/sql-core";

const lastServicedOn = subquery(sql<string | null>`(select max(${sv.servicedOn})::text from ${sv}
  where ${sv.assetId} = ${as_.id} and ${sv.deletedAt} is null)`);

export const assetColumns = () => ({
  id: as_.id, codeNumber: as_.codeNumber, name: as_.name, brandModel: as_.brandModel, category: as_.category,
  location: as_.location, purchasedOn: as_.purchasedOn, price: as_.price, store: as_.store, warrantyMonths: as_.warrantyMonths,
  serialNumber: as_.serialNumber, serviceIntervalMonths: as_.serviceIntervalMonths, note: as_.note, photoUrl: as_.photoUrl,
  lastServicedOn, createdAt: as_.createdAt,
});

export const serviceColumns = () => ({
  id: sv.id, assetId: sv.assetId, kind: sv.kind, servicedOn: sv.servicedOn, cost: sv.cost, provider: sv.provider,
  note: sv.note, transactionId: sv.transactionId, createdAt: sv.createdAt,
});

type AssetRow = Awaited<ReturnType<typeof findAssets>>[number];

/** Label code plus derived warranty and next service (when `today` is known). */
export const describeAsset = (a: AssetRow, today?: string) => ({
  ...a,
  code: formatAssetCode(a.codeNumber),
  /** Derived from `today`; null when the request did not send it. */
  warranty: today ? warranty(a.purchasedOn, a.warrantyMonths, today) : null,
  ...(today ? nextService(a.purchasedOn, a.serviceIntervalMonths, a.lastServicedOn, today) : { nextServiceOn: null, daysUntilService: null }),
});

export const findAssets = (householdId: string, where?: ReturnType<typeof and>) =>
  db
    .select(assetColumns())
    .from(as_)
    .where(and(forHousehold(as_, householdId), where))
    .orderBy(asc(as_.codeNumber))
    .limit(500);

export async function getAsset(householdId: string, id: string) {
  const [row] = await findAssets(householdId, eq(as_.id, id));
  if (!row) throw new NotFoundError("Asset not found");
  return row;
}

export const searchFilter = (q: string) => {
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return or(ilike(as_.name, like), ilike(as_.brandModel, like), ilike(as_.location, like), ilike(as_.serialNumber, like));
};

export const listServices = (householdId: string, assetId?: string) =>
  db
    .select(serviceColumns())
    .from(sv)
    .where(and(forHousehold(sv, householdId), assetId ? eq(sv.assetId, assetId) : undefined))
    .orderBy(desc(sv.servicedOn), desc(sv.createdAt))
    .limit(500);

export const serviceTotal = (rows: { cost: string | null }[]) => sumMoney(rows.map((r) => r.cost));

/**
 * The insert of an expense transaction for "also record it in Finance", checked like any transaction.
 * Returned as a batch item plus its id so the caller can insert its own row in the same batch.
 */
export async function expenseInsert(
  v: Viewer,
  target: { accountId: string; categoryId: string; pocketId?: string | null; scope: "household" | "personal" },
  amount: string,
  description: string,
  day: string,
  tz: string,
) {
  await validateTransactionRefs(v, { ...target, type: "expense" });
  const id = crypto.randomUUID();
  const op = db.insert(financeTransactions).values({
    id, householdId: v.householdId, createdBy: v.userId, accountId: target.accountId, pocketId: target.pocketId ?? null,
    categoryId: target.categoryId, type: "expense", amount, scope: target.scope, description, occurredAt: zonedDayToInstant(day, tz),
  });
  return { id, op };
}
