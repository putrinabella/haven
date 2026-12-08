import test from "node:test";
import assert from "node:assert/strict";
import { choreSchedule, choreWeek, nextTurn } from "./chores-core.ts";

test("turn rotates through members", () => {
  assert.equal(nextTurn(["a", "b"], "a"), "b");
  assert.equal(nextTurn(["a", "b"], "b"), "a");
  assert.equal(nextTurn(["a", "b", "c"], "c"), "a");
  assert.equal(nextTurn(["a", "b"], "gone"), "a");
  assert.equal(nextTurn([], "a"), null);
});

test("a chore is due after its interval", () => {
  assert.deepEqual(choreSchedule(3, "2026-11-29", "2026-12-02"), { isDue: true, nextDueOn: "2026-12-02", daysUntilDue: 0 });
  assert.equal(choreSchedule(7, "2026-11-30", "2026-12-02").isDue, false);
  assert.equal(choreSchedule(7, null, "2026-12-02").isDue, true);
});

test("the week lists what each member did, without scores", () => {
  const w = choreWeek(["a", "b"], [
    { doneBy: "a", choreName: "Dishes" },
    { doneBy: "a", choreName: "Laundry" },
    { doneBy: "a", choreName: "Laundry" },
    { doneBy: "x", choreName: "Dishes" },
  ]);
  assert.equal(w.total, 3);
  assert.deepEqual(w.members, [
    { userId: "a", chores: ["Laundry", "Dishes"] },
    { userId: "b", chores: [] },
  ]);
  assert.equal(choreWeek(["a"], []).total, 0);
});
