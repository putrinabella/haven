import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import { addDays } from "@/server/date-core";
import { dayInfo, forecast, type CycleSettings, type DayInfo, type Forecast, type PeriodRecord } from "../cycle-core";
import { cyclePeriods, cycleProfiles } from "../schema";

export type CycleProfile = typeof cycleProfiles.$inferSelect;

/**
 * Who is asking about the household's tracked cycle:
 *  - "subject": the tracked member; reads and writes everything.
 *  - "partner": any other member; with partnerAccess "full" reads everything (writes nothing but the care
 *    checklist and, as a couple's record, intimacy), with "guide_only" sees the phase, the next period and
 *    the partner guide only: no fertility, logs, notes or intimacy.
 */
export interface CycleAccess {
  profile: CycleProfile;
  role: "subject" | "partner";
  full: boolean;
}

export async function findProfile(householdId: string) {
  const [p] = await db.select().from(cycleProfiles).where(forHousehold(cycleProfiles, householdId)).limit(1);
  return p ?? null;
}

export async function cycleAccess(ctx: { householdId: string; userId: string }): Promise<CycleAccess> {
  const profile = await findProfile(ctx.householdId);
  if (!profile) throw new NotFoundError("Cycle tracking is not set up");
  const role = profile.subjectUserId === ctx.userId ? "subject" : "partner";
  return { profile, role, full: role === "subject" || profile.partnerAccess === "full" };
}

export function requireSubject(a: CycleAccess) {
  if (a.role !== "subject") throw new ForbiddenError("Only the tracked member can change this");
}
export function requireFull(a: CycleAccess) {
  if (!a.full) throw new ForbiddenError("The tracked member shares only the partner guide");
}

export const settingsOf = (p: CycleProfile): CycleSettings => ({
  cycleLength: p.cycleLength, periodLength: p.periodLength, lutealLength: p.lutealLength, headsUpDays: p.headsUpDays,
});

export const loadPeriods = (householdId: string, profileId: string) =>
  db
    .select({ id: cyclePeriods.id, startedOn: cyclePeriods.startedOn, endedOn: cyclePeriods.endedOn, note: cyclePeriods.note })
    .from(cyclePeriods)
    .where(and(forHousehold(cyclePeriods, householdId), eq(cyclePeriods.profileId, profileId)))
    .orderBy(asc(cyclePeriods.startedOn))
    .limit(400);

/** What a guide-only partner may see of a day: phase and period, never fertility. */
export const partnerDay = (d: DayInfo) => ({
  date: d.date, cycleDay: d.cycleDay, cycleLength: d.cycleLength, phase: d.phase, isPeriod: d.isPeriod, isPms: d.isPms, isProjected: d.isProjected,
});

export function shapeForecast(f: Forecast, full: boolean) {
  if (full) return f;
  return {
    today: partnerDay(f.today), nextPeriodOn: f.nextPeriodOn, daysUntilNextPeriod: f.daysUntilNextPeriod,
    isHeadsUp: f.isHeadsUp, isAlert: f.isAlert, guideKey: f.guideKey, careCycleKey: f.careCycleKey,
  };
}

export async function forecastFor(a: CycleAccess, householdId: string, today: string) {
  const periods: PeriodRecord[] = await loadPeriods(householdId, a.profile.id);
  return { periods, forecast: forecast(today, periods, settingsOf(a.profile)) };
}

/** Day-by-day predictions over [from, to], shaped for the caller. */
export function predictDays(a: CycleAccess, periods: PeriodRecord[], from: string, to: string) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const info = dayInfo(d, periods, settingsOf(a.profile));
    if (info) out.push(a.full ? info : partnerDay(info));
  }
  return out;
}

/** Profile as returned by the API. */
export const profileDto = (p: CycleProfile, role: "subject" | "partner") => ({
  id: p.id, subjectUserId: p.subjectUserId, role, cycleLength: p.cycleLength, periodLength: p.periodLength,
  lutealLength: p.lutealLength, headsUpDays: p.headsUpDays, goal: p.goal, partnerAccess: p.partnerAccess,
  headsUpSentFor: p.headsUpSentFor,
});
