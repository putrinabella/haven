import { eq } from "drizzle-orm";
import { assets } from "@/features/assets/schema";
import { parseAssetCode } from "@/features/assets/assets-core";
import { describeAsset, findAssets } from "@/features/assets/server/assets";
import { assetGetQuery, codeParam } from "@/features/assets/validation";
import { NotFoundError } from "@/server/errors";
import { defineRoute } from "@/server/route";

/** Opens an asset from a scanned label: "HAV-0003", "3" or a URL ending in the code. */
export const GET = defineRoute({ name: "assets.byCode", auth: "household", params: codeParam, query: assetGetQuery }, async ({ household, params, query }) => {
  const n = parseAssetCode(decodeURIComponent(params.code));
  if (!n) throw new NotFoundError("Asset not found");
  const [row] = await findAssets(household.householdId, eq(assets.codeNumber, n));
  if (!row) throw new NotFoundError("Asset not found");
  return describeAsset(row, query.today);
});
