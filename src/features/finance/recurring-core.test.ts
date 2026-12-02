import test from "node:test";
import assert from "node:assert/strict";
import { monthsDue } from "./recurring-core.ts";

const rule = { dayOfMonth: 5, startsOn: "2026-01-01", endsOn: null };

test("due on its day, not before", () => {
  assert.deepEqual(monthsDue({ ...rule, startsOn: "2026-12-01" }, "2026-12-04"), []);
  assert.deepEqual(monthsDue({ ...rule, startsOn: "2026-12-01" }, "2026-12-05"), [{ month: "2026-12", dueOn: "2026-12-05" }]);
});

test("catches up at most three months", () => {
  assert.deepEqual(
    monthsDue(rule, "2026-12-10").map((m) => m.month),
    ["2026-10", "2026-11", "2026-12"],
  );
});

test("respects start and end dates", () => {
  assert.deepEqual(monthsDue({ ...rule, startsOn: "2026-11-06" }, "2026-12-10").map((m) => m.month), ["2026-12"]);
  assert.deepEqual(monthsDue({ ...rule, endsOn: "2026-11-30" }, "2026-12-10").map((m) => m.month), ["2026-10", "2026-11"]);
});

test("day 31 lands on the last day of short months", () => {
  assert.deepEqual(monthsDue({ ...rule, dayOfMonth: 31 }, "2027-02-28").at(-1), { month: "2027-02", dueOn: "2027-02-28" });
});
