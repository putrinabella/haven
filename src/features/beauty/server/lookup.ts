import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { forHousehold } from "@/server/soft-delete";
import { draftFromOpenBeautyFacts, isRetailBarcode, type BeautyCategoryName, type ProductDraft } from "../beauty-core";
import { beautyBrands as b, beautyProducts as p, beautyWishlist as w } from "../schema";
import { wishCategorySql } from "./resources";

type Ctx = { householdId: string; userId: string };

export type Lookup =
  | { source: "shelf"; productId: string; draft: null }
  | { source: "wishlist" | "openbeautyfacts"; productId: null; draft: ProductDraft }
  | { source: null; productId: null; draft: null };

const OBF = "https://world.openbeautyfacts.org/api/v2/product";
const FIELDS = "product_name,product_name_en,product_name_id,brands,categories_tags";
// Only the barcode leaves the server: no household or user data. A generic client name, as the
// service asks apps to identify themselves.
const USER_AGENT = "Haven/1.0 (household app)";
const TIMEOUT_MS = 4000;

// Public product data changes rarely: remember answers (misses for a shorter time) per server instance.
const cache = new Map<string, { at: number; draft: ProductDraft | null }>();
const HIT_MS = 24 * 60 * 60_000;
const MISS_MS = 60 * 60_000;
const MAX_CACHED = 500;

/** Open Beauty Facts' entry for a barcode, or null (unknown, unreachable, slow or odd answer). */
export async function openBeautyFacts(code: string): Promise<ProductDraft | null> {
  if (!isRetailBarcode(code)) return null;
  const seen = cache.get(code);
  if (seen && Date.now() - seen.at < (seen.draft ? HIT_MS : MISS_MS)) return seen.draft;
  let draft: ProductDraft | null = null;
  try {
    const res = await fetch(`${OBF}/${code}.json?fields=${FIELDS}`, {
      headers: { "user-agent": USER_AGENT, accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    // 404 is "not in the database"; anything else that is not ok is the service, so don't remember it.
    if (!res.ok && res.status !== 404) return null;
    draft = res.ok ? draftFromOpenBeautyFacts(await res.json()) : null;
  } catch {
    return null;
  }
  if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value!);
  cache.set(code, { at: Date.now(), draft });
  return draft;
}

/**
 * What a scanned barcode is, most useful first: a product on the shelf (add stock), something on the
 * wishlist (its details), then the public Open Beauty Facts database. Lookup failures are a miss,
 * never an error: the person can always type the product in.
 */
export async function lookupBarcode(ctx: Ctx, code: string): Promise<Lookup> {
  const [shelf] = await db
    .select({ id: p.id })
    .from(p)
    .where(and(forHousehold(p, ctx.householdId), eq(p.barcode, code)))
    .limit(1);
  if (shelf) return { source: "shelf", productId: shelf.id, draft: null };

  const [wish] = await db
    // The category key: a built-in one or the id of one of the household's own (the add form takes either).
    .select({ name: w.name, category: sql<BeautyCategoryName>`${wishCategorySql}`, brand: b.name })
    .from(w)
    .innerJoin(b, eq(b.id, w.brandId))
    .where(and(forHousehold(w, ctx.householdId), eq(w.barcode, code)))
    .limit(1);
  if (wish) return { source: "wishlist", productId: null, draft: wish };

  const draft = await openBeautyFacts(code);
  return draft ? { source: "openbeautyfacts", productId: null, draft } : { source: null, productId: null, draft: null };
}
