import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts as a } from "@/features/finance/schema";
import { accountBalance, assertAccountUnused, requireAccount, resolveOwnership, visibleAccount, type Viewer } from "@/features/finance/server/queries";
import { accountUpdate, idParam } from "@/features/finance/validation";
import { ConflictError, NotFoundError } from "@/server/errors";
import { isUniqueViolation } from "@/server/db-errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

const cols = {
  id: a.id, name: a.name, type: a.type, currency: a.currency, openingBalance: a.openingBalance,
  color: a.color, iconSlug: a.iconSlug, isArchived: a.isArchived, ownerUserId: a.ownerUserId, isPrivate: a.isPrivate,
  balance: accountBalance,
};
const one = async (v: Viewer, id: string) => {
  const [row] = await db.select(cols).from(a).where(and(forHousehold(a, v.householdId), eq(a.id, id), visibleAccount(v.userId))).limit(1);
  if (!row) throw new NotFoundError("Account not found");
  return row;
};

export const GET = defineRoute({ name: "finance.accounts.get", auth: "household", params: idParam }, ({ household, params }) =>
  one(household, params.id),
);

export const PATCH = defineRoute(
  { name: "finance.accounts.update", auth: "household", params: idParam, body: accountUpdate },
  async ({ household, params, body }) => {
    const current = await requireAccount(household, params.id);
    const owner = await resolveOwnership(household, body, current);
    try {
      await db.update(a).set({ ...body, ...owner }).where(and(forHousehold(a, household.householdId), eq(a.id, params.id)));
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictError("An account with that name already exists");
      throw e;
    }
    return one(household, params.id);
  },
);

export const DELETE = defineRoute(
  { name: "finance.accounts.delete", auth: "household", params: idParam },
  async ({ household, params }) => {
    await requireAccount(household, params.id);
    await assertAccountUnused(household.householdId, params.id);
    await db.update(a).set(softDeleteValues(household)).where(and(forHousehold(a, household.householdId), eq(a.id, params.id)));
    return noContent();
  },
);
