import test from "node:test";
import assert from "node:assert/strict";
import { inPantry, sameItem, scoreRecipe } from "./food-core.ts";

test("item names match loosely but not too loosely", () => {
  assert.equal(sameItem("Telur", "telur ayam"), true);
  assert.equal(sameItem("  Bawang  Putih ", "bawang putih"), true);
  assert.equal(sameItem("es", "Kecap manis"), false);
  assert.equal(sameItem("Bayam", "Tahu"), false);
});

test("expired pantry items do not count", () => {
  const pantry = [{ name: "Susu UHT", expiresOn: "2026-12-01" }, { name: "Beras", expiresOn: null }];
  assert.equal(inPantry("susu uht", pantry, "2026-12-02"), false);
  assert.equal(inPantry("Beras", pantry, "2026-12-02"), true);
});

test("recipes that rescue expiring food score higher", () => {
  const pantry = [
    { name: "Bayam", expiresOn: "2026-12-03" },
    { name: "Tahu", expiresOn: "2026-12-04" },
    { name: "Bawang putih", expiresOn: null },
  ];
  const tumis = scoreRecipe(["Bayam", "Tahu", "Bawang putih", "Cabai rawit"], 15, pantry, "2026-12-02");
  assert.deepEqual(tumis.missing, ["Cabai rawit"]);
  assert.deepEqual(tumis.useSoon, ["Bayam", "Tahu"]);
  const soto = scoreRecipe(["Ayam", "Kunyit", "Bawang putih"], 50, pantry, "2026-12-02");
  assert.ok(tumis.score > soto.score);
});
