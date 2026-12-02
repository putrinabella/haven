import test from "node:test";
import assert from "node:assert/strict";
import { dueStatus, nextUnpaid, occurrenceIn } from "./bills-core.ts";

test("occurrence respects start, end and short months", () => {
  const bill = { dayOfMonth: 31, startsOn: "2026-10-15", endsOn: "2027-01-31" };
  assert.equal(occurrenceIn(bill, "2026-09"), null);
  assert.equal(occurrenceIn(bill, "2026-11"), "2026-11-30");
  assert.equal(occurrenceIn({ ...bill, dayOfMonth: 10 }, "2026-10"), null); // the 10th is before startsOn
  assert.equal(occurrenceIn(bill, "2027-02"), null);
});

test("status buckets", () => {
  assert.equal(dueStatus("2026-12-01", "2026-12-02", false).status, "overdue");
  assert.equal(dueStatus("2026-12-02", "2026-12-02", false).status, "due_today");
  assert.equal(dueStatus("2026-12-09", "2026-12-02", false).status, "due_soon");
  assert.equal(dueStatus("2026-12-10", "2026-12-02", false).status, "upcoming");
  assert.deepEqual(dueStatus("2026-12-01", "2026-12-02", true), { status: "paid", daysUntil: -1 });
});

test("next unpaid is the oldest open occurrence in the window", () => {
  const bill = { dayOfMonth: 5, startsOn: "2026-01-01" };
  assert.deepEqual(nextUnpaid(bill, new Set(["2026-10", "2026-11"]), "2026-12-02"), { period: "2026-12", dueOn: "2026-12-05" });
  assert.deepEqual(nextUnpaid(bill, new Set(["2026-10"]), "2026-12-02"), { period: "2026-11", dueOn: "2026-11-05" });
  assert.equal(nextUnpaid(bill, new Set(["2026-10", "2026-11", "2026-12", "2027-01"]), "2026-12-02"), null);
});
