import test from "node:test";
import assert from "node:assert/strict";
import {
  categoryFromTags,
  costPerMonth,
  draftFromOpenBeautyFacts,
  isRetailBarcode,
  monthsOfUse,
  nextBottleHint,
} from "./beauty-core.ts";

test("only retail barcodes are looked up", () => {
  assert.equal(isRetailBarcode("8992821100156"), true);
  assert.equal(isRetailBarcode("12345678"), true);
  assert.equal(isRetailBarcode("1234567"), false);
  assert.equal(isRetailBarcode("https://example.com"), false);
  assert.equal(isRetailBarcode("ABC12345678"), false);
});

test("categories from Open Beauty Facts tags and names", () => {
  assert.equal(categoryFromTags(["en:face-creams"]), "moisturizer");
  assert.equal(categoryFromTags(["en:sunscreens", "en:face-creams"]), "sunscreen");
  assert.equal(categoryFromTags(["en:shampoos"]), "haircare");
  assert.equal(categoryFromTags(["en:shower-gels"]), "bodycare");
  assert.equal(categoryFromTags(["en:lipsticks"]), "makeup");
  assert.equal(categoryFromTags(["en:micellar-waters"]), "cleanser");
  assert.equal(categoryFromTags([], "Niacinamide Serum 10%"), "serum");
  assert.equal(categoryFromTags([], "UV Shield SPF 50"), "sunscreen");
  assert.equal(categoryFromTags(["en:something-else"], "Thing"), null);
});

test("draft from an Open Beauty Facts answer", () => {
  assert.deepEqual(
    draftFromOpenBeautyFacts({
      status: 1,
      product: { product_name: "  UV Shield  Essential Sunscreen Gel ", brands: "Wardah, Paragon", categories_tags: ["en:sunscreens"] },
    }),
    { brand: "Wardah", name: "UV Shield Essential Sunscreen Gel", category: "sunscreen" },
  );
  // Name in another language field only.
  assert.deepEqual(
    draftFromOpenBeautyFacts({ status: 1, product: { product_name: "", product_name_id: "Sabun Mandi", brands: "" } }),
    { brand: null, name: "Sabun Mandi", category: "bodycare" },
  );
  assert.equal(draftFromOpenBeautyFacts({ status: 0, status_verbose: "product not found" }), null);
  assert.equal(draftFromOpenBeautyFacts({ status: 1, product: { brands: "", product_name: "" } }), null);
  assert.equal(draftFromOpenBeautyFacts(null), null);
  assert.equal(draftFromOpenBeautyFacts("<html>"), null);
});

test("cost per month of use", () => {
  assert.equal(monthsOfUse("2026-01-01", "2026-01-05"), 1);
  assert.deepEqual(
    costPerMonth([
      // 120.000 over 90 days (2.96 months), 60.000 over 30 days (counted as 1): 180.000 / 3.96
      { price: "120000", openedDate: "2026-01-01", closedOn: "2026-04-01" },
      { price: "60000.00", openedDate: "2026-04-01", closedOn: "2026-05-01" },
      // ignored: no price, not closed, free sample, dates the wrong way round
      { price: null, openedDate: "2026-01-01", closedOn: "2026-02-01" },
      { price: "50000", openedDate: "2026-01-01", closedOn: null },
      { price: "0", openedDate: "2026-01-01", closedOn: "2026-02-01" },
      { price: "50000", openedDate: "2026-03-01", closedOn: "2026-02-01" },
    ]),
    { perMonth: 45493, bottles: 2 },
  );
  assert.equal(costPerMonth([]), null);
});

test("which bottle to use first", () => {
  const today = "2026-12-04";
  assert.equal(nextBottleHint(today, [], "2027-01-01"), null);
  assert.deepEqual(nextBottleHint(today, [{ expiryDate: "2026-11-30" }, { expiryDate: null }], null), { kind: "expired", count: 1 });
  assert.deepEqual(nextBottleHint(today, [{ expiryDate: "2027-06-01" }, { expiryDate: "2027-01-20" }], "2026-12-20"), {
    kind: "openNext",
    date: "2027-01-20",
  });
  assert.deepEqual(nextBottleHint(today, [{ expiryDate: "2027-06-01" }, { expiryDate: "2027-01-20" }], "2027-08-01"), {
    kind: "nextExpires",
    date: "2027-01-20",
    soon: true,
  });
  assert.deepEqual(nextBottleHint(today, [{ expiryDate: "2027-06-01" }], null), { kind: "nextExpires", date: "2027-06-01", soon: false });
  assert.equal(nextBottleHint(today, [{ expiryDate: null }], null), null);
  assert.deepEqual(nextBottleHint(today, [{ expiryDate: null }], "2026-12-10"), { kind: "openNext", date: null });
});
