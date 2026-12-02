import { aliasedTable, and, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts as a, financeTransfers as tr } from "@/features/finance/schema";
import { requireAccount, visibleAccount } from "@/features/finance/server/queries";
import { transferCreate, transferQuery } from "@/features/finance/validation";
import { ValidationError } from "@/server/errors";
import { created, defineRoute, paginated } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

const to = aliasedTable(a, "to_account");

/**
 * Transfers touching at least one account the caller can see. The side that is another member's private
 * account is masked (id and name null): you see that money left a shared account, not where it went.
 */
export const GET = defineRoute(
  { name: "finance.transfers.list", auth: "household", query: transferQuery },
  async ({ household, query }) => {
    const fromVisible = visibleAccount(household.userId, a);
    const toVisible = visibleAccount(household.userId, to);
    const where = and(forHousehold(tr, household.householdId), sql`(${fromVisible} or ${toVisible})`);
    const [totalRow] = await db
      .select({ n: count() })
      .from(tr)
      .innerJoin(a, eq(a.id, tr.fromAccountId))
      .innerJoin(to, eq(to.id, tr.toAccountId))
      .where(where);
    const items = await db
      .select({
        id: tr.id, amount: tr.amount, description: tr.description, occurredAt: tr.occurredAt,
        fromAccountId: sql<string | null>`case when ${fromVisible} then ${tr.fromAccountId} end`,
        fromAccountName: sql<string | null>`case when ${fromVisible} then ${a.name} end`,
        toAccountId: sql<string | null>`case when ${toVisible} then ${tr.toAccountId} end`,
        toAccountName: sql<string | null>`case when ${toVisible} then ${to.name} end`,
      })
      .from(tr)
      .innerJoin(a, eq(a.id, tr.fromAccountId))
      .innerJoin(to, eq(to.id, tr.toAccountId))
      .where(where)
      .orderBy(desc(tr.occurredAt), desc(tr.id))
      .limit(query.size)
      .offset((query.page - 1) * query.size);
    return paginated(items, totalRow?.n ?? 0, query.page, query.size);
  },
);

export const POST = defineRoute(
  { name: "finance.transfers.create", auth: "household", body: transferCreate },
  async ({ household, user, body }) => {
    if (body.fromAccountId === body.toAccountId) {
      throw new ValidationError("Invalid transfer", { toAccountId: ["Choose two different accounts"] });
    }
    const from = await requireAccount(household, body.fromAccountId, "fromAccountId");
    const dest = await requireAccount(household, body.toAccountId, "toAccountId");
    if (from.isArchived || dest.isArchived) throw new ValidationError("Invalid transfer", { fromAccountId: ["An account is archived"] });
    if (from.currency !== dest.currency) {
      throw new ValidationError("Invalid transfer", { toAccountId: [`Accounts use different currencies (${from.currency} and ${dest.currency})`] });
    }
    const [row] = await db
      .insert(tr)
      .values({ ...body, householdId: household.householdId, createdBy: user.id })
      .returning({ id: tr.id });
    return created({ id: row!.id });
  },
);
