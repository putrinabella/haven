import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeGoalContributions as gc } from "@/features/finance/schema";
import { requireGoal, savedFor } from "@/features/finance/server/resources";
import { contributionCreate, idParam } from "@/features/finance/validation";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

const contributionColumns = () => ({
  id: gc.id,
  goalId: gc.goalId,
  amount: gc.amount,
  note: gc.note,
  contributedAt: gc.contributedAt,
  createdAt: gc.createdAt,
});

export const GET = defineRoute(
  {
    name: "finance.goals.contributions.list",
    auth: "household",
    params: idParam,
  },
  async ({ household, params }) => {
    await requireGoal(household.householdId, params.id);

    return db
      .select(contributionColumns())
      .from(gc)
      .where(
        and(forHousehold(gc, household.householdId), eq(gc.goalId, params.id)),
      )
      .orderBy(desc(gc.contributedAt), desc(gc.createdAt))
      .limit(500);
  },
);

export const POST = defineRoute(
  {
    name: "finance.goals.contributions.create",
    auth: "household",
    params: idParam,
    body: contributionCreate,
  },
  async ({ household, params, body }) => {
    await requireGoal(household.householdId, params.id);

    const contributionId = crypto.randomUUID();
    await db.insert(gc).values({
      id: contributionId,
      householdId: household.householdId,
      createdBy: household.userId,
      goalId: params.id,
      amount: body.amount,
      note: body.note ?? null,
      contributedAt: body.contributedAt
        ? sql`${body.contributedAt}::timestamptz`
        : sql`now()`,
    });

    const [contribution] = await db
      .select(contributionColumns())
      .from(gc)
      .where(eq(gc.id, contributionId));

    const savedAmount = await savedFor(params.id);

    return created({ contribution, savedAmount });
  },
);
