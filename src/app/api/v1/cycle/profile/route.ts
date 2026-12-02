import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cycleCareChecks, cycleDayLogs, cycleIntimacyLogs, cyclePeriods, cycleProfiles } from "@/features/cycle/schema";
import { cycleAccess, findProfile, loadPeriods, profileDto, requireSubject } from "@/features/cycle/server/access";
import { profilePut } from "@/features/cycle/validation";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

/** The household's cycle profile and the caller's role, or `null` when tracking is not set up. */
export const GET = defineRoute({ name: "cycle.profile.get", auth: "household" }, async ({ household }) => {
  const p = await findProfile(household.householdId);
  return p ? profileDto(p, p.subjectUserId === household.userId ? "subject" : "partner") : null;
});

/**
 * Sets up tracking (the caller becomes the tracked member) or updates its settings (tracked member only).
 * `lastPeriodStartedOn` logs a first period when none is logged yet.
 */
export const PUT = defineRoute({ name: "cycle.profile.put", auth: "household", body: profilePut }, async ({ household, body }) => {
  const { lastPeriodStartedOn, ...settings } = body;
  const hid = household.householdId;
  const base = { householdId: hid, createdBy: household.userId };
  const existing = await findProfile(hid);
  let profileId: string;
  if (existing) {
    requireSubject({ profile: existing, role: existing.subjectUserId === household.userId ? "subject" : "partner", full: true });
    profileId = existing.id;
    if (Object.keys(settings).length) {
      await db.update(cycleProfiles).set(settings).where(and(forHousehold(cycleProfiles, hid), eq(cycleProfiles.id, profileId)));
    }
    if (lastPeriodStartedOn && (await loadPeriods(hid, profileId)).length === 0) {
      await db.insert(cyclePeriods).values({ ...base, profileId, startedOn: lastPeriodStartedOn });
    }
  } else {
    profileId = crypto.randomUUID();
    const ops = [
      db.insert(cycleProfiles).values({ ...base, ...settings, id: profileId, subjectUserId: household.userId }),
      ...(lastPeriodStartedOn ? [db.insert(cyclePeriods).values({ ...base, profileId, startedOn: lastPeriodStartedOn })] : []),
    ];
    try {
      await db.batch(ops as never);
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictError("Cycle tracking is already set up in this household");
      throw e;
    }
  }
  const p = (await findProfile(hid))!;
  return profileDto(p, "subject");
});

/** Stops tracking: the tracked member removes the profile and every log (soft delete; purge removes it for good). */
export const DELETE = defineRoute({ name: "cycle.profile.delete", auth: "household" }, async ({ household }) => {
  const a = await cycleAccess(household);
  requireSubject(a);
  const hid = household.householdId;
  const gone = softDeleteValues(household);
  const pid = a.profile.id;
  await db.batch([
    db.delete(cycleCareChecks).where(and(eq(cycleCareChecks.householdId, hid), eq(cycleCareChecks.profileId, pid))),
    db.update(cycleIntimacyLogs).set(gone).where(and(forHousehold(cycleIntimacyLogs, hid), eq(cycleIntimacyLogs.profileId, pid))),
    db.update(cycleDayLogs).set(gone).where(and(forHousehold(cycleDayLogs, hid), eq(cycleDayLogs.profileId, pid))),
    db.update(cyclePeriods).set(gone).where(and(forHousehold(cyclePeriods, hid), eq(cyclePeriods.profileId, pid))),
    db.update(cycleProfiles).set(gone).where(and(forHousehold(cycleProfiles, hid), eq(cycleProfiles.id, pid))),
  ]);
  return noContent();
});
