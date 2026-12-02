import test from "node:test";
import assert from "node:assert/strict";
import { buildDigest, isGone, localDay, partnerPush } from "./push-core.ts";

test("local day follows the device time zone", () => {
  const at = new Date("2026-12-01T20:00:00Z");
  assert.equal(localDay(at, "Asia/Jakarta"), "2026-12-02");
  assert.equal(localDay(at, "UTC"), "2026-12-01");
  assert.equal(localDay(at, "Not/AZone"), "2026-12-01");
});

test("digest puts urgent items first and caps the lines", () => {
  const d = buildDigest(
    [
      { title: "Bills soon", severity: "normal", daysUntil: 3 },
      { title: "Electricity due today", severity: "high", daysUntil: 0 },
      { title: "Anniversary", severity: "normal", daysUntil: 5 },
      { title: "Pantry: milk", severity: "normal", daysUntil: 2 },
    ],
    "2026-12-02",
  )!;
  assert.equal(d.title, "1 thing needs attention today");
  assert.equal(d.body.split("\n")[0], "• Electricity due today");
  assert.equal(d.body.split("\n").at(-1), "+1 more");
  assert.equal(d.tag, "digest-2026-12-02");
});

test("no reminders, no digest", () => {
  assert.equal(buildDigest([], "2026-12-02"), null);
});

test("404 and 410 mean the subscription is gone", () => {
  assert.equal(isGone(410), true);
  assert.equal(isGone(404), true);
  assert.equal(isGone(500), false);
});

test("partner push: only listed kinds, opens the right page", () => {
  const p = partnerPush({ kind: "life.chores.done", title: "Dishes done" }, "Yoga");
  assert.deepEqual(p, { title: "Yoga", body: "Dishes done", url: "/finance?tab=chores", tag: "partner-life.chores.done" });
  assert.equal(partnerPush({ kind: "food.logs.created", title: "Soto" }, "Yoga"), null);
});

test("partner push: private entries never notify, missing name falls back", () => {
  assert.equal(partnerPush({ kind: "life.tasks.created", title: "x", visibleTo: "u1" }, "Yoga"), null);
  assert.equal(partnerPush({ kind: "life.tasks.created", title: "x" }, "  ")?.title, "Haven");
});
