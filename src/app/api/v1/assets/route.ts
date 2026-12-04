import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { assets } from "@/features/assets/schema";
import { expenseInsert } from "@/features/finance/server/expense";
import { describeAsset, findAssets, getAsset, searchFilter } from "@/features/assets/server/assets";
import { assetCreate, assetListQuery } from "@/features/assets/validation";
import { recordActivity } from "@/server/activity";
import { isUniqueViolation } from "@/server/db-errors";
import { sumMoney } from "@/server/money-core";
import { created, defineRoute } from "@/server/route";

/** Assets with derived warranty / next service, plus a summary for the header cards. */
export const GET = defineRoute({ name: "assets.list", auth: "household", query: assetListQuery }, async ({ household, query }) => {
  const rows = await findAssets(
    household.householdId,
    and(query.category ? eq(assets.category, query.category) : undefined, query.q ? searchFilter(query.q) : undefined),
  );
  const items = rows.map((r) => describeAsset(r, query.today));
  return {
    summary: {
      count: items.length,
      totalValue: sumMoney(items.map((i) => i.price)),
      warrantyActive: items.filter((i) => i.warranty?.status === "active" || i.warranty?.status === "expiring").length,
      warrantyExpiring: items.filter((i) => i.warranty?.status === "expiring").length,
      serviceDue: items.filter((i) => i.daysUntilService !== null && i.daysUntilService <= 14).length,
    },
    items,
  };
});

/**
 * Adds an asset with the next label number (never reused, deleted assets included). Optionally records
 * the purchase as an expense in the same batch.
 */
export const POST = defineRoute({ name: "assets.create", auth: "household", body: assetCreate }, async ({ household, body }) => {
  const { expense, tz, ...fields } = body;
  const hid = household.householdId;
  const tx = expense ? await expenseInsert(household, expense, fields.price!, `Purchase: ${fields.name}`, fields.purchasedOn, tz) : null;
  const assetId = crypto.randomUUID();
  const nextCode = sql`(select coalesce(max(${assets.codeNumber}), 0) + 1 from ${assets} where ${assets.householdId} = ${hid})`;
  for (let attempt = 0; ; attempt++) {
    const insert = db.insert(assets).values({ ...fields, id: assetId, householdId: hid, createdBy: household.userId, codeNumber: nextCode });
    try {
      if (tx) await db.batch([tx.op, insert] as never);
      else await insert;
      break;
    } catch (e) {
      // Two assets added at the same moment can race for a number: try again with the next one.
      if (isUniqueViolation(e) && attempt < 3) continue;
      throw e;
    }
  }
  const out = describeAsset(await getAsset(hid, assetId));
  await recordActivity(household, { kind: "assets.created", title: `New asset: ${out.name} (${out.code})`, iconSlug: "package", entityType: "assets", entityId: assetId });
  return created({ ...out, transactionId: tx?.id ?? null });
});
