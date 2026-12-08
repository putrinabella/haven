import "server-only";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { assets } from "@/features/assets/schema";
import { parseAssetCode } from "@/features/assets/assets-core";
import { beautyBrands, beautyProducts, beautyWishlist } from "@/features/beauty/schema";
import { financeAccounts, financeBills, financeIncomePlans, financeTransactions } from "@/features/finance/schema";
import { visibleIncome } from "@/features/finance/server/income";
import { visibleAccount } from "@/features/finance/server/resources";
import { foodLogs, foodPantryItems, foodPlaces, foodRecipes } from "@/features/food/schema";
import { lifeBuyItems, lifeChores, lifeEvents, lifeMemories, lifeNotes, lifeTasks } from "@/features/life/schema";
import type { CrudTable } from "@/server/crud";
import { forHousehold } from "@/server/soft-delete";

// A formatted note's snippet drops its markup (see note-format-core): list markers at line starts, then
// **, __, ==, * markers, keeping escaped characters. Plain notes are shown as typed.
const RICH_LIST_MARK = String.raw`^(- |\d+\. )`;
const RICH_INLINE_MARK = String.raw`\\([\\*_=.\-])|\*\*|__|==|\*`;
const RICH_KEEP = String.raw`\1`;

export interface SearchHit {
  type: string;
  id: string;
  title: string;
  subtitle: string | null;
}

/** `%q%` with LIKE wildcards escaped, so "50%" searches for the text "50%". */
const pattern = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * Global search across modules (ILIKE, case-insensitive), at most `limit` hits per type. Private finance
 * rows of another member and cycle data are never searched.
 */
export async function search(ctx: { householdId: string; userId: string }, q: string, limit: number) {
  const like = pattern(q);
  const hid = ctx.householdId;
  const m = (...cols: Parameters<typeof ilike>[0][]) => or(...cols.map((c) => ilike(c, like)));

  const run = (type: string, table: CrudTable, title: SQL | Parameters<typeof ilike>[0], subtitle: SQL | Parameters<typeof ilike>[0] | null, match: SQL | undefined, extra?: SQL) =>
    db
      .select({ id: table.id, title: sql<string>`${title}`, subtitle: subtitle ? sql<string | null>`${subtitle}` : sql<null>`null` })
      .from(table)
      .where(and(forHousehold(table, hid), match, extra))
      .orderBy(sql`${title}`)
      .limit(limit)
      .then((rows) => rows.map((r) => ({ type, ...r }) as SearchHit));

  const brandOf = (t: typeof beautyProducts | typeof beautyWishlist) =>
    sql<string>`(select ${beautyBrands.name} from ${beautyBrands} where ${beautyBrands.id} = ${t.brandId})`;
  const code = parseAssetCode(q);
  const groups = await Promise.all([
    run("life.tasks", lifeTasks, lifeTasks.title, lifeTasks.dueOn, m(lifeTasks.title, lifeTasks.note)),
    run("life.notes", lifeNotes, lifeNotes.title, sql`left(case when ${lifeNotes.format} = 'rich' then regexp_replace(regexp_replace(${lifeNotes.body}, ${RICH_LIST_MARK}, '', 'gn'), ${RICH_INLINE_MARK}, ${RICH_KEEP}, 'g') else ${lifeNotes.body} end, 120)`, m(lifeNotes.title, lifeNotes.body)),
    run("life.events", lifeEvents, lifeEvents.title, lifeEvents.location, m(lifeEvents.title, lifeEvents.location, lifeEvents.note)),
    run("life.memories", lifeMemories, lifeMemories.title, lifeMemories.locationName, m(lifeMemories.title, lifeMemories.caption, lifeMemories.locationName)),
    run("life.buyItems", lifeBuyItems, lifeBuyItems.name, lifeBuyItems.quantity, m(lifeBuyItems.name)),
    run("life.chores", lifeChores, lifeChores.name, null, m(lifeChores.name)),
    run("food.logs", foodLogs, foodLogs.dishName, foodLogs.placeName, m(foodLogs.dishName, foodLogs.placeName, foodLogs.note)),
    run("food.places", foodPlaces, foodPlaces.name, foodPlaces.area, m(foodPlaces.name, foodPlaces.cuisine, foodPlaces.area, foodPlaces.mustTry)),
    run("food.recipes", foodRecipes, foodRecipes.name, null, m(foodRecipes.name)),
    run("food.pantry", foodPantryItems, foodPantryItems.name, foodPantryItems.quantity, m(foodPantryItems.name)),
    run("beauty.products", beautyProducts, sql`${brandOf(beautyProducts)} || ' ' || ${beautyProducts.name}`, null, m(brandOf(beautyProducts), beautyProducts.name, beautyProducts.barcode)),
    run("beauty.wishlist", beautyWishlist, sql`${brandOf(beautyWishlist)} || ' ' || ${beautyWishlist.name}`, null, m(brandOf(beautyWishlist), beautyWishlist.name)),
    run("finance.bills", financeBills, financeBills.name, financeBills.amount, m(financeBills.name, financeBills.note)),
    run("finance.incomePlans", financeIncomePlans, financeIncomePlans.name, financeIncomePlans.amount, m(financeIncomePlans.name), visibleIncome(ctx.userId)),
    // Subtitle is the label code (HAV-0003), so a scanned or typed code finds its asset.
    run("assets", assets, assets.name, sql`'HAV-' || lpad(${assets.codeNumber}::text, 4, '0')`,
      or(m(assets.name, assets.brandModel, assets.location, assets.serialNumber), code ? eq(assets.codeNumber, code) : undefined)),
    db
      .select({ id: financeTransactions.id, title: sql<string>`coalesce(${financeTransactions.description}, '')`, subtitle: sql<string>`${financeTransactions.amount}::text` })
      .from(financeTransactions)
      .innerJoin(financeAccounts, eq(financeAccounts.id, financeTransactions.accountId))
      .where(and(forHousehold(financeTransactions, hid), visibleAccount(ctx.userId), ilike(financeTransactions.description, like)))
      .orderBy(desc(financeTransactions.occurredAt))
      .limit(limit)
      .then((rows) => rows.map((r) => ({ type: "finance.transactions", ...r }) as SearchHit)),
  ]);
  return groups.flat();
}
