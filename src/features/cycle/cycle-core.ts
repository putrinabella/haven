// Menstrual cycle predictions. Pure (no I/O, no framework imports) so every rule is unit-tested.
// Calendar estimates only: the API says so, and it is never presented as contraception.
import { addDays, diffDays } from "../../server/date-core.ts";

export type Phase = "menstrual" | "follicular" | "ovulation" | "luteal";
/** Chance of conception on a day, relative to the estimated ovulation day. */
export type Chance = "peak" | "high" | "medium" | "low";
/** Which partner-guide content applies today. "pms" also covers the heads-up days before a period. */
export type GuideKey = Phase | "pms";

export interface CycleSettings {
  /** Fallback cycle length until there are at least two logged periods. */
  cycleLength: number;
  /** Fallback period length until periods have an end date. */
  periodLength: number;
  /** Ovulation is estimated this many days before the next period (usually 14). */
  lutealLength: number;
  /** "Heads-up" starts this many days before the next period. */
  headsUpDays: number;
}

export interface PeriodRecord {
  startedOn: string;
  endedOn: string | null;
}

export interface CycleStats {
  averageLength: number;
  periodLength: number;
  /** Longest minus shortest recent cycle, in days. */
  variability: number;
  isRegular: boolean;
  /** Recent cycle lengths, oldest first (at most 6). */
  recentLengths: number[];
}

export interface DayInfo {
  date: string;
  cycleDay: number;
  cycleLength: number;
  cycleStartedOn: string;
  /** True when the cycle start is a projection, not a logged period. */
  isProjected: boolean;
  phase: Phase;
  isPeriod: boolean;
  isFertile: boolean;
  isOvulation: boolean;
  isPms: boolean;
  chance: Chance;
}

export interface Forecast {
  today: DayInfo;
  nextPeriodOn: string;
  daysUntilNextPeriod: number;
  nextOvulationOn: string;
  fertileWindow: { from: string; to: string };
  pmsStartsOn: string;
  /** Within `headsUpDays` of the next period (and not on it yet). */
  isHeadsUp: boolean;
  /** Period, PMS or heads-up: the partner guide switches to its "gentle mode". */
  isAlert: boolean;
  guideKey: GuideKey;
  /** Partner checklist items are stored per cycle under this date, so they reset every cycle. */
  careCycleKey: string;
  stats: CycleStats;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const sortByStart = (periods: PeriodRecord[]) => [...periods].sort((a, b) => a.startedOn.localeCompare(b.startedOn));

export function cycleStats(periods: PeriodRecord[], settings: CycleSettings): CycleStats {
  const sorted = sortByStart(periods);
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const g = diffDays(sorted[i - 1]!.startedOn, sorted[i]!.startedOn);
    if (g >= 15 && g <= 60) gaps.push(g); // a gap outside this range is a logging mistake or a skipped log
  }
  const recentLengths = gaps.slice(-6);
  const lengths = sorted
    .filter((p) => p.endedOn)
    .map((p) => diffDays(p.startedOn, p.endedOn!) + 1)
    .filter((n) => n >= 1 && n <= 14)
    .slice(-6);
  const averageLength = recentLengths.length ? clamp(Math.round(avg(recentLengths)), 21, 45) : settings.cycleLength;
  const variability = recentLengths.length ? Math.max(...recentLengths) - Math.min(...recentLengths) : 0;
  return {
    averageLength,
    periodLength: lengths.length ? clamp(Math.round(avg(lengths)), 2, 10) : settings.periodLength,
    variability,
    isRegular: variability <= 7,
    recentLengths,
  };
}

/** Ovulation day within a cycle of `length` days (1-based), never inside the period itself. */
const ovulationDay = (length: number, luteal: number, periodLength: number) => Math.max(periodLength + 1, length - luteal);

function chanceFor(cycleDay: number, ovDay: number): Chance {
  const d = cycleDay - ovDay;
  if (d >= -2 && d <= 0) return "peak";
  if (d === -3 || d === -4) return "high";
  if (d === -5 || d === 1) return "medium";
  return "low";
}

/**
 * Where `date` falls in the cycle. Dates between two logged periods use the real cycle; dates after the
 * last logged period are projected with the average length. Null before the first logged period.
 */
export function dayInfo(date: string, periods: PeriodRecord[], settings: CycleSettings, stats = cycleStats(periods, settings)): DayInfo | null {
  const sorted = sortByStart(periods);
  let idx = -1;
  for (let i = 0; i < sorted.length; i++) if (sorted[i]!.startedOn <= date) idx = i;
  if (idx < 0) return null;

  const start = sorted[idx]!;
  const nextStart = sorted[idx + 1];
  const sinceStart = diffDays(start.startedOn, date);

  let cycleStartedOn: string;
  let cycleLength: number;
  let isProjected: boolean;
  let periodLength: number;
  if (nextStart) {
    cycleStartedOn = start.startedOn;
    cycleLength = diffDays(start.startedOn, nextStart.startedOn);
    isProjected = false;
  } else {
    const L = stats.averageLength;
    const offset = Math.floor(sinceStart / L) * L;
    cycleStartedOn = addDays(start.startedOn, offset);
    cycleLength = L;
    isProjected = offset > 0;
  }
  if (!isProjected && start.endedOn) periodLength = diffDays(start.startedOn, start.endedOn) + 1;
  else periodLength = stats.periodLength;

  const cycleDay = diffDays(cycleStartedOn, date) + 1;
  const ovDay = ovulationDay(cycleLength, settings.lutealLength, periodLength);
  const isPeriod = cycleDay <= periodLength;
  const phase: Phase = isPeriod ? "menstrual" : cycleDay < ovDay - 1 ? "follicular" : cycleDay <= ovDay + 1 ? "ovulation" : "luteal";
  return {
    date,
    cycleDay,
    cycleLength,
    cycleStartedOn,
    isProjected,
    phase,
    isPeriod,
    isFertile: cycleDay >= ovDay - 5 && cycleDay <= ovDay + 1,
    isOvulation: cycleDay === ovDay,
    isPms: !isPeriod && cycleDay > cycleLength - 6,
    chance: chanceFor(cycleDay, ovDay),
  };
}

export function forecast(today: string, periods: PeriodRecord[], settings: CycleSettings): Forecast | null {
  const stats = cycleStats(periods, settings);
  const info = dayInfo(today, periods, settings, stats);
  if (!info) return null;

  // Past the logged history the current cycle is projected, so the next period is one cycle after its start.
  const nextPeriodOn = addDays(info.cycleStartedOn, info.cycleLength);
  const L = info.cycleLength;
  const ovDay = ovulationDay(L, settings.lutealLength, stats.periodLength);
  const ovThisCycle = addDays(info.cycleStartedOn, ovDay - 1);
  // After this cycle's window closed, show the next cycle's (projected with the average length).
  const nextCycleOv = addDays(nextPeriodOn, ovulationDay(stats.averageLength, settings.lutealLength, stats.periodLength) - 1);
  const windowOv = info.cycleDay <= ovDay + 1 ? ovThisCycle : nextCycleOv;
  const nextOvulationOn = info.cycleDay <= ovDay ? ovThisCycle : nextCycleOv;
  const pmsThisCycle = addDays(info.cycleStartedOn, L - 6);
  const pmsStartsOn = info.cycleDay <= L - 5 ? pmsThisCycle : addDays(nextPeriodOn, stats.averageLength - 6);

  const daysUntilNextPeriod = diffDays(today, nextPeriodOn);
  const isHeadsUp = !info.isPeriod && daysUntilNextPeriod <= settings.headsUpDays;
  const isAlert = info.isPeriod || info.isPms || isHeadsUp;
  return {
    today: info,
    nextPeriodOn,
    daysUntilNextPeriod,
    nextOvulationOn,
    fertileWindow: { from: addDays(windowOv, -5), to: addDays(windowOv, 1) },
    pmsStartsOn,
    isHeadsUp,
    isAlert,
    guideKey: info.isPeriod ? "menstrual" : info.isPms || isHeadsUp ? "pms" : info.phase,
    careCycleKey: info.isPeriod ? info.cycleStartedOn : nextPeriodOn,
    stats,
  };
}

/** Partner checklist for the gentle-mode days. Keys only: the copy lives in the front end (it is translated). */
export const CARE_ITEMS = ["comfort_snacks", "warm_compress", "pads_stock", "take_over_chores", "free_weekend", "sweet_message"] as const;
export type CareItem = (typeof CARE_ITEMS)[number];
