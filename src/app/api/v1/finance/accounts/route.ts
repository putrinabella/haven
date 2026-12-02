import { asc, eq, and } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts as a } from "@/features/finance/schema";
import { accountBalance, resolveOwnership, visibleAccount } from "@/features/finance/server/queries";
import { accountCreate } from "@/features/finance/validation";
import { ConflictError } from "@/server/errors";
import { isUniqueViolation } from "@/server/db-errors";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

const accountCols = {
  id: a.id, name: a.name, type: a.type, currency: a.currency, openingBalance: a.openingBalance,
  color: a.color, iconSlug: a.iconSlug, isArchived: a.isArchived, ownerUserId: a.ownerUserId, isPrivate: a.isPrivate,
  balance: accountBalance,
};

/** Shared accounts plus the caller's own private ones (other members' private accounts are invisible). */
export const GET = defineRoute({ name: "finance.accounts.list", auth: "household" }, ({ household }) =>
  db.select(accountCols).from(a).where(and(forHousehold(a, household.householdId), visibleAccount(household.userId))).orderBy(asc(a.name)),
);

export const POST = defineRoute(
  { name: "finance.accounts.create", auth: "household", body: accountCreate },
  async ({ household, user, body }) => {
    const owner = await resolveOwnership(household, body);
    try {
      const [row] = await db
        .insert(a)
        .values({ ...body, ...owner, householdId: household.householdId, createdBy: user.id })
        .returning({ id: a.id });
      const [out] = await db.select(accountCols).from(a).where(and(forHousehold(a, household.householdId), eq(a.id, row!.id)));
      return created(out);
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictError("An account with that name already exists");
      throw e;
    }
  },
);
