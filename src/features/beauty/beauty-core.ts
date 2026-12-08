/*
 * Beauty rules with no I/O: barcode lookups, cost per month of use, which bottle to use first.
 * Shared by the server and the screens; tested in beauty-core.test.ts.
 */

export type BeautyCategoryName =
  | "cleanser"
  | "toner"
  | "serum"
  | "moisturizer"
  | "sunscreen"
  | "makeup"
  | "haircare"
  | "bodycare"
  | "fragrance"
  | "tools"
  | "other";

/** What a barcode lookup can fill in for "New product". Any part may be missing. */
export interface ProductDraft {
  brand: string | null;
  name: string | null;
  category: BeautyCategoryName | null;
}

/** A barcode worth looking up: 8 to 14 digits (EAN-8, UPC-A, EAN-13, GTIN-14). */
export const isRetailBarcode = (code: string) => /^\d{8,14}$/.test(code);

// Checked in order: the first rule with a matching word wins (sunscreen before moisturizer, so an
// "SPF day cream" counts as sunscreen; hair before body, so "hair and body wash" is haircare).
const CATEGORY_WORDS: [BeautyCategoryName, string[]][] = [
  ["sunscreen", ["sunscreen", "sun-protection", "sun-care", "sunblock", "spf", "tabir-surya"]],
  ["haircare", ["hair", "shampoo", "conditioner", "rambut"]],
  ["fragrance", ["perfume", "fragrance", "eau-de", "parfum", "cologne", "deodorant"]],
  ["makeup", ["make-up", "makeup", "lipstick", "lip-", "mascara", "foundation", "eyeshadow", "eyeliner", "blush", "concealer", "powder", "nail", "cushion"]],
  ["cleanser", ["cleanser", "cleansing", "face-wash", "facial-wash", "micellar", "makeup-remover", "make-up-remover", "pembersih"]],
  ["toner", ["toner", "lotion-tonique", "essence", "mist"]],
  ["serum", ["serum", "ampoule", "booster"]],
  ["moisturizer", ["moisturi", "cream", "creme", "gel-cream", "face-care", "facial-care", "night-care", "day-care", "pelembab"]],
  ["bodycare", ["body", "shower", "bath", "soap", "hand-", "foot", "lotion", "sabun"]],
  ["tools", ["brush", "sponge", "razor", "applicator", "cotton"]],
];

/** Best guess of a category from Open Beauty Facts tags ("en:face-creams") and the product name. */
export function categoryFromTags(tags: readonly string[], name = ""): BeautyCategoryName | null {
  const words = [...tags.map((t) => t.replace(/^[a-z]{2}:/, "")), name.toLowerCase().replace(/\s+/g, "-")];
  for (const [cat, keys] of CATEGORY_WORDS)
    if (words.some((w) => keys.some((k) => w.includes(k)))) return cat;
  return null;
}

const clean = (s: unknown, max: number) =>
  typeof s === "string" && s.trim() ? s.trim().replace(/\s+/g, " ").slice(0, max) : null;

/**
 * An Open Beauty Facts v2 answer (`/api/v2/product/{code}.json`) as a draft, or null when the
 * product is unknown there or has neither a brand nor a name.
 */
export function draftFromOpenBeautyFacts(json: unknown): ProductDraft | null {
  const body = json as { status?: unknown; product?: Record<string, unknown> } | null;
  if (!body || body.status !== 1 || !body.product) return null;
  const p = body.product;
  const name = clean(p.product_name, 120) ?? clean(p.product_name_en, 120) ?? clean(p.product_name_id, 120);
  // "brands" is a comma separated list, most specific first.
  const brand = clean(typeof p.brands === "string" ? p.brands.split(",")[0] : null, 80);
  if (!name && !brand) return null;
  const tags = Array.isArray(p.categories_tags) ? p.categories_tags.filter((t): t is string => typeof t === "string") : [];
  return { brand, name, category: categoryFromTags(tags, name ?? "") };
}

const DAY = 86_400_000;
const AVG_MONTH_DAYS = 30.44;
const dayNumber = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY;

/** Months between two calendar days, at least one (a bottle used up in a week still "cost" a month). */
export const monthsOfUse = (opened: string, closed: string) =>
  Math.max(1, (dayNumber(closed) - dayNumber(opened)) / AVG_MONTH_DAYS);

/**
 * What a product costs per month of use, from its used-up bottles that have a price, an opened
 * date and a closed date: total price / total months. Null when no bottle qualifies.
 */
export function costPerMonth(
  units: readonly { price: string | null; openedDate: string | null; closedOn: string | null }[],
): { perMonth: number; bottles: number } | null {
  let price = 0;
  let months = 0;
  let bottles = 0;
  for (const u of units) {
    const amount = u.price === null ? NaN : Number(u.price);
    if (!u.openedDate || !u.closedOn || !(amount > 0) || u.closedOn < u.openedDate) continue;
    price += amount;
    months += monthsOfUse(u.openedDate, u.closedOn);
    bottles++;
  }
  return bottles ? { perMonth: Math.round(price / months), bottles } : null;
}

/** Days from `today` to `day` (negative when it has passed). */
export const daysBetween = (today: string, day: string) => Math.round(dayNumber(day) - dayNumber(today));

export type NextBottleHint =
  | { kind: "expired"; count: number }
  | { kind: "nextExpires"; date: string; soon: boolean }
  | { kind: "openNext"; date: string | null }
  | null;

/**
 * The one thing worth saying about a product's bottles, most urgent first:
 * - backups already past their expiry date,
 * - the opened bottle is near its use-by (30 days) while a backup waits: open that one next,
 * - otherwise which backup to open next, by its expiry ("soon" within 60 days).
 * `backups` are this product's unopened units; `openedUntil` is the opened unit's use-by date.
 */
export function nextBottleHint(
  today: string,
  backups: readonly { expiryDate: string | null }[],
  openedUntil: string | null,
): NextBottleHint {
  if (!backups.length) return null;
  const expired = backups.filter((b) => b.expiryDate && b.expiryDate < today).length;
  if (expired) return { kind: "expired", count: expired };
  const dated = backups
    .map((b) => b.expiryDate)
    .filter((d): d is string => !!d)
    .sort();
  const next = dated[0] ?? null;
  if (openedUntil && daysBetween(today, openedUntil) <= 30) return { kind: "openNext", date: next };
  if (!next) return null;
  return { kind: "nextExpires", date: next, soon: daysBetween(today, next) <= 60 };
}
