import test from "node:test";
import assert from "node:assert/strict";
import { formatAssetCode, nextService, parseAssetCode, warranty } from "./assets-core.ts";

test("asset codes round-trip, including scanned links", () => {
  assert.equal(formatAssetCode(3), "HAV-0003");
  assert.equal(parseAssetCode("HAV-0003"), 3);
  assert.equal(parseAssetCode("https://haven.app/assets#hav-0012"), 12);
  assert.equal(parseAssetCode(" 7 "), 7);
  assert.equal(parseAssetCode("HAV-0000"), null);
  assert.equal(parseAssetCode("hello"), null);
});

test("warranty status", () => {
  assert.deepEqual(warranty("2025-01-15", 24, "2026-12-02"), { status: "active", endsOn: "2027-01-15", daysLeft: 44 });
  assert.equal(warranty("2025-01-01", 24, "2026-12-02").status, "expiring"); // 30 days left
  assert.equal(warranty("2024-01-01", 12, "2026-12-02").status, "expired");
  assert.equal(warranty("2026-11-01", 12, "2026-12-02").status, "active");
  assert.equal(warranty("2026-11-01", 0, "2026-12-02").status, "none");
});

test("next service counts from the last service, else from purchase", () => {
  assert.equal(nextService("2025-06-01", 6, "2026-08-20", "2026-12-02").nextServiceOn, "2027-02-20");
  assert.equal(nextService("2026-07-01", 6, null, "2026-12-02").daysUntilService, 30);
  assert.equal(nextService("2026-07-01", null, null, "2026-12-02").nextServiceOn, null);
});
