import "server-only";
import { and, isNull } from "drizzle-orm";
import { db } from "@/db";
import { forHousehold } from "@/server/soft-delete";
import { sameItem } from "../../food/food-core";
import { lifeBuyItems as b } from "../schema";

type BuyCategory = (typeof b.$inferInsert)["category"];

/**
 * Adds items to the household buy list, skipping any already on it and not yet checked off (same item,
 * loosely matched), and duplicates within the request. Safe to call twice.
 */
export async function addToBuyList(
  ctx: { householdId: string; userId: string },
  items: { name: string; quantity?: string | null }[],
  category: NonNullable<BuyCategory> = "groceries",
): Promise<{ added: string[]; skipped: string[] }> {
  const open = await db.select({ name: b.name }).from(b).where(and(forHousehold(b, ctx.householdId), isNull(b.checkedAt)));
  const taken = open.map((x) => x.name);
  const added: { name: string; quantity: string | null }[] = [];
  const skipped: string[] = [];
  for (const item of items) {
    if ([...taken, ...added.map((a) => a.name)].some((n) => sameItem(n, item.name))) skipped.push(item.name);
    else added.push({ name: item.name.slice(0, 120), quantity: item.quantity?.slice(0, 40) ?? null });
  }
  if (added.length) {
    await db.insert(b).values(added.map((a) => ({ householdId: ctx.householdId, createdBy: ctx.userId, name: a.name, quantity: a.quantity, category })));
  }
  return { added: added.map((a) => a.name), skipped };
}
