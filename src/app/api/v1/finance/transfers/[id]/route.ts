import { aliasedTable, and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts as a, financeIncomeReceipts as ir, financeTransfers as tr } from "@/features/finance/schema";
import { visibleAccount } from "@/features/finance/server/queries";
import { idParam } from "@/features/finance/validation";
import { NotFoundError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

const to = aliasedTable(a, "to_account");

/**
 * A transfer is immutable once recorded (delete and re-create to correct it), which keeps history trustworthy.
 * Only a member who can see one of its accounts may delete it; an allowance receipt it recorded is undone with it.
 */
export const DELETE = defineRoute(
  { name: "finance.transfers.delete", auth: "household", params: idParam },
  async ({ household, params }) => {
    const [found] = await db
      .select({ id: tr.id })
      .from(tr)
      .innerJoin(a, eq(a.id, tr.fromAccountId))
      .innerJoin(to, eq(to.id, tr.toAccountId))
      .where(
        and(
          forHousehold(tr, household.householdId), eq(tr.id, params.id),
          sql`(${visibleAccount(household.userId, a)} or ${visibleAccount(household.userId, to)})`,
        ),
      )
      .limit(1);
    if (!found) throw new NotFoundError("Transfer not found");
    const gone = softDeleteValues(household);
    await db.batch([
      db.update(tr).set(gone).where(and(forHousehold(tr, household.householdId), eq(tr.id, params.id))),
      db.update(ir).set(gone).where(and(forHousehold(ir, household.householdId), eq(ir.transferId, params.id))),
    ]);
    return noContent();
  },
);
