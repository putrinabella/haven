import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  addMonths,
  addMonthsToMonth,
  dayInMonth,
  diffDays,
  eachDay,
  isValidDay,
  lastDayOfMonth,
  nextAnnual,
} from "./date-core.ts";

test("adds and diffs days across month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(diffDays("2026-12-25", "2027-01-04"), 10);
});

test("rejects impossible dates", () => {
  assert.equal(isValidDay("2026-02-30"), false);
  assert.equal(isValidDay("2028-02-29"), true);
  assert.equal(isValidDay("26-2-1"), false);
});

test("monthly days are clamped to the month end", () => {
  assert.equal(dayInMonth("2026-02", 31), "2026-02-28");
  assert.equal(dayInMonth("2028-02", 30), "2028-02-29");
  assert.equal(dayInMonth("2026-04", 0), "2026-04-01");
  assert.equal(lastDayOfMonth("2026-11"), "2026-11-30");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonthsToMonth("2026-12", 1), "2027-01");
  assert.equal(addMonthsToMonth("2026-01", -2), "2025-11");
});

test("next anniversary is today or later", () => {
  assert.equal(nextAnnual("2023-12-14", "2026-12-02"), "2026-12-14");
  assert.equal(nextAnnual("2023-12-01", "2026-12-02"), "2027-12-01");
  assert.equal(nextAnnual("2023-12-02", "2026-12-02"), "2026-12-02");
  assert.equal(nextAnnual("2024-02-29", "2026-03-01"), "2027-02-28");
});

test("eachDay is inclusive", () => {
  assert.deepEqual(eachDay("2026-12-30", "2027-01-01"), ["2026-12-30", "2026-12-31", "2027-01-01"]);
});

test("a local calendar day becomes the right instant", async () => {
  const { zonedDayToInstant } = await import("./date-core.ts");
  assert.equal(zonedDayToInstant("2026-12-02", "Asia/Jakarta").toISOString(), "2026-12-02T05:00:00.000Z");
  assert.equal(zonedDayToInstant("2026-12-02", "UTC").toISOString(), "2026-12-02T12:00:00.000Z");
  assert.equal(zonedDayToInstant("2026-07-01", "America/New_York").toISOString(), "2026-07-01T16:00:00.000Z");
});

test("yearly dates inside a range", async () => {
  const { annualIn } = await import("./date-core.ts");
  assert.deepEqual(annualIn("2023-12-14", "2026-12-01", "2027-01-31"), ["2026-12-14"]);
  assert.deepEqual(annualIn("2023-01-05", "2026-12-01", "2027-01-31"), ["2027-01-05"]);
  assert.deepEqual(annualIn("2027-01-05", "2026-12-01", "2027-01-04"), []);
  assert.deepEqual(annualIn("2024-02-29", "2026-02-01", "2026-03-01"), ["2026-02-28"]);
});
