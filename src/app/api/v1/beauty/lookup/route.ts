import { lookupBarcode } from "@/features/beauty/server/lookup";
import { lookupQuery } from "@/features/beauty/validation";
import { defineRoute } from "@/server/route";

/** A scanned barcode: on the shelf already, on the wishlist, or known to Open Beauty Facts. */
export const GET = defineRoute(
  { name: "beauty.lookup", auth: "household", query: lookupQuery },
  async ({ household, query }) => lookupBarcode(household, query.barcode),
);
