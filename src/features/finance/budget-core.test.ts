import test from "node:test";
import assert from "node:assert/strict";
import { budgetStatus } from "./budget-core.ts";

test("budget levels at 80% and 100%", () => {
  assert.deepEqual(budgetStatus("0", "1000000.00"), { pct: 0, level: "ok" });
  assert.deepEqual(budgetStatus("799999.99", "1000000.00"), { pct: 79, level: "ok" });
  assert.deepEqual(budgetStatus("800000", "1000000"), { pct: 80, level: "warn" });
  assert.deepEqual(budgetStatus("1000000", "1000000"), { pct: 100, level: "over" });
  assert.deepEqual(budgetStatus("1500000", "1000000"), { pct: 150, level: "over" });
});

test("zero budget never warns", () => {
  assert.deepEqual(budgetStatus("50000", "0"), { pct: 0, level: "ok" });
});
