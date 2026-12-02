import test from "node:test";
import assert from "node:assert/strict";
import { choreBalance, choreSchedule, nextTurn } from "./chores-core.ts";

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

test("balance suggests the member with fewer points", () => {
  const b = choreBalance(["a", "b"], [{ doneBy: "a", points: 3 }, { doneBy: "b", points: 1 }, { doneBy: "x", points: 9 }]);
  assert.equal(b.total, 4);
  assert.equal(b.suggestedNext, "b");
  assert.deepEqual(b.members, [{ userId: "a", points: 3, share: 75 }, { userId: "b", points: 1, share: 25 }]);
  assert.equal(choreBalance(["a", "b"], []).isBalanced, true);
});
