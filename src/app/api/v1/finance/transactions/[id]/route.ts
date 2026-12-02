import { assetServices } from "@/features/assets/schema";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  financeAccounts as a,
  financeBillPayments as bp,
  financeCategories as c,
  financeIncomeReceipts as ir,
  financePockets as p,
  financeTransactions as t,
} from "@/features/finance/schema";
import { validateTransactionRefs, visibleAccount, visiblePocket, type Viewer } from "@/features/finance/server/queries";
import { idParam, transactionUpdate } from "@/features/finance/validation";
import { NotFoundError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

const cols = {
  id: t.id, type: t.type, status: t.status, amount: t.amount, description: t.description, occurredAt: t.occurredAt,
  accountId: t.accountId, accountName: a.name, categoryId: t.categoryId, categoryName: c.name,
  pocketId: t.pocketId, pocketName: p.name, scope: t.scope, createdBy: t.createdBy,
};
const one = async (v: Viewer, id: string) => {
  const [row] = await db
    .select(cols)
    .from(t)
    .innerJoin(a, eq(a.id, t.accountId))
    .innerJoin(c, eq(c.id, t.categoryId))
    .leftJoin(p, eq(p.id, t.pocketId))
    .where(
      and(
        forHousehold(t, v.householdId), eq(t.id, id),
        visibleAccount(v.userId, a), sql`(${p.id} is null or ${visiblePocket(v.userId, p)})`,
      ),
    )
    .limit(1);
  if (!row) throw new NotFoundError("Transaction not found");
  return row;
};

export const GET = defineRoute({ name: "finance.transactions.get", auth: "household", params: idParam }, ({ household, params }) =>
  one(household, params.id),
);

export const PATCH = defineRoute(
  { name: "finance.transactions.update", auth: "household", params: idParam, body: transactionUpdate },
  async ({ household, params, body }) => {
    const current = await one(household, params.id);
    // Validate the MERGED result: changing only `type` must still match the existing category, etc.
    await validateTransactionRefs(household, {
      accountId: body.accountId ?? current.accountId,
      pocketId: body.pocketId === undefined ? current.pocketId : body.pocketId,
      categoryId: body.categoryId ?? current.categoryId,
      type: body.type ?? current.type,
    });
    await db.update(t).set(body).where(and(forHousehold(t, household.householdId), eq(t.id, params.id)));
    return one(household, params.id);
  },
);

export const DELETE = defineRoute(
  { name: "finance.transactions.delete", auth: "household", params: idParam },
  async ({ household, params }) => {
    await one(household, params.id);
    // A bill payment or income receipt recorded by this transaction is undone with it (one batch).
    const gone = softDeleteValues(household);
    await db.batch([
      db.update(t).set(gone).where(and(forHousehold(t, household.householdId), eq(t.id, params.id))),
      db.update(bp).set(gone).where(and(forHousehold(bp, household.householdId), eq(bp.transactionId, params.id))),
      db.update(ir).set(gone).where(and(forHousehold(ir, household.householdId), eq(ir.transactionId, params.id))),
      // An asset service keeps its history; it just no longer points at a recorded expense.
      db.update(assetServices).set({ transactionId: null }).where(and(forHousehold(assetServices, household.householdId), eq(assetServices.transactionId, params.id))),
    ]);
    return noContent();
  },
);
