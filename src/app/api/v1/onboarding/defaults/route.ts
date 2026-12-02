import { z } from "zod";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { beautyCategories } from "@/features/beauty/schema";
import {
  DEFAULT_ACCOUNT, DEFAULT_BEAUTY_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES, DEFAULT_POCKETS, pick,
} from "@/features/dashboard/onboarding";
import { financeAccounts, financeCategories, financePockets } from "@/features/finance/schema";
import type { CrudTable } from "@/server/crud";
import { defineRoute } from "@/server/route";

const body = z.object({
  language: z.enum(["en", "id"]).default("en"),
  currency: z.string().regex(/^[A-Z]{3}$/).default("IDR"),
});

/**
 * Seeds starter finance categories, a cash account, budget pockets and beauty categories. Each group is
 * only seeded while that list is still empty (counting deleted rows too), so calling it again, or after
 * the household removed a default, changes nothing. Returns what was created.
 */
export const POST = defineRoute({ name: "onboarding.defaults", auth: "household", minRole: "admin", body }, async ({ household, body }) => {
  const hid = household.householdId;
  const base = { householdId: hid, createdBy: household.userId };
  // Deleted rows count too: a household that removed the defaults does not get them back.
  const isEmpty = async (table: CrudTable) => {
    const [r] = await db.select({ n: count() }).from(table).where(eq(table.householdId, hid));
    return (r?.n ?? 0) === 0;
  };
  const lang = body.language;
  const seeded: string[] = [];
  const ops = [];

  if (await isEmpty(financeCategories)) {
    ops.push(
      db
        .insert(financeCategories)
        .values([
          ...DEFAULT_EXPENSE_CATEGORIES.map((c) => ({ ...base, type: "expense" as const, name: pick(c.name, lang), iconSlug: c.iconSlug })),
          ...DEFAULT_INCOME_CATEGORIES.map((c) => ({ ...base, type: "income" as const, name: pick(c.name, lang), iconSlug: c.iconSlug })),
        ])
        .onConflictDoNothing(),
    );
    seeded.push("finance.categories");
  }
  if (await isEmpty(financeAccounts)) {
    ops.push(
      db
        .insert(financeAccounts)
        .values({ ...base, type: "cash", name: pick(DEFAULT_ACCOUNT.name, lang), iconSlug: DEFAULT_ACCOUNT.iconSlug, currency: body.currency })
        .onConflictDoNothing(),
    );
    seeded.push("finance.accounts");
  }
  if (await isEmpty(financePockets)) {
    ops.push(
      db
        .insert(financePockets)
        .values(DEFAULT_POCKETS.map((p, i) => ({ ...base, name: pick(p.name, lang), iconSlug: p.iconSlug, color: p.color, sortOrder: i })))
        .onConflictDoNothing(),
    );
    seeded.push("finance.pockets");
  }
  if (await isEmpty(beautyCategories)) {
    ops.push(
      db
        .insert(beautyCategories)
        .values(DEFAULT_BEAUTY_CATEGORIES.map((c, i) => ({ ...base, name: pick(c.name, lang), iconSlug: c.iconSlug, sortOrder: i })))
        .onConflictDoNothing(),
    );
    seeded.push("beauty.categories");
  }
  if (ops.length) await db.batch(ops as never);
  return { seeded };
});

