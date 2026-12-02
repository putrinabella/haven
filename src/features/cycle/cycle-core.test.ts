import test from "node:test";
import assert from "node:assert/strict";
import { cycleStats, dayInfo, forecast, type CycleSettings, type PeriodRecord } from "./cycle-core.ts";

const settings: CycleSettings = { cycleLength: 28, periodLength: 5, lutealLength: 14, headsUpDays: 3 };
const periods: PeriodRecord[] = [
  { startedOn: "2026-10-01", endedOn: "2026-10-05" },
  { startedOn: "2026-10-29", endedOn: "2026-11-02" },
  { startedOn: "2026-11-26", endedOn: null },
];

test("stats average the gaps between logged periods", () => {
  const s = cycleStats(periods, settings);
  assert.equal(s.averageLength, 28);
  assert.equal(s.periodLength, 5);
  assert.equal(s.variability, 0);
  assert.deepEqual(s.recentLengths, [28, 28]);
});

test("stats fall back to settings without history and ignore impossible gaps", () => {
  assert.equal(cycleStats([{ startedOn: "2026-11-26", endedOn: null }], { ...settings, cycleLength: 31 }).averageLength, 31);
  const s = cycleStats([{ startedOn: "2026-01-01", endedOn: null }, { startedOn: "2026-01-05", endedOn: null }], settings);
  assert.deepEqual(s.recentLengths, []);
});

test("phases follow the cycle day", () => {
  assert.equal(dayInfo("2026-11-27", periods, settings)!.phase, "menstrual");
  const d7 = dayInfo("2026-12-02", periods, settings)!;
  assert.equal(d7.cycleDay, 7);
  assert.equal(d7.phase, "follicular");
  assert.equal(d7.isFertile, false);
  const ov = dayInfo("2026-12-09", periods, settings)!; // day 14
  assert.equal(ov.isOvulation, true);
  assert.equal(ov.phase, "ovulation");
  assert.equal(ov.chance, "peak");
  assert.equal(dayInfo("2026-12-20", periods, settings)!.isPms, true); // day 25 of 28
});

test("history uses the real cycle, the future is projected", () => {
  const past = dayInfo("2026-10-10", periods, settings)!;
  assert.equal(past.cycleStartedOn, "2026-10-01");
  assert.equal(past.isProjected, false);
  const future = dayInfo("2026-12-25", periods, settings)!; // day 2 of the projected cycle
  assert.equal(future.cycleStartedOn, "2026-12-24");
  assert.equal(future.isProjected, true);
  assert.equal(future.isPeriod, true);
  assert.equal(dayInfo("2026-09-01", periods, settings), null);
});

test("forecast: next period, fertile window, heads-up and guide", () => {
  const f = forecast("2026-12-02", periods, settings)!;
  assert.equal(f.nextPeriodOn, "2026-12-24");
  assert.equal(f.daysUntilNextPeriod, 22);
  assert.equal(f.nextOvulationOn, "2026-12-09");
  assert.deepEqual(f.fertileWindow, { from: "2026-12-04", to: "2026-12-10" });
  assert.equal(f.isAlert, false);
  assert.equal(f.guideKey, "follicular");
  assert.equal(f.careCycleKey, "2026-12-24");

  const late = forecast("2026-12-21", periods, settings)!;
  assert.equal(late.isHeadsUp, true);
  assert.equal(late.isAlert, true);
  assert.equal(late.guideKey, "pms");
  assert.equal(late.nextOvulationOn, "2027-01-06"); // this cycle's ovulation already passed

  const during = forecast("2026-11-27", periods, settings)!;
  assert.equal(during.guideKey, "menstrual");
  assert.equal(during.careCycleKey, "2026-11-26");
});
