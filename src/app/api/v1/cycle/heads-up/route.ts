import { and, eq, isNull, or, ne } from "drizzle-orm";
import { db } from "@/db";
import { cycleProfiles } from "@/features/cycle/schema";
import { cycleAccess, forecastFor, requireSubject } from "@/features/cycle/server/access";
import { headsUpBody } from "@/features/cycle/validation";
import { recordActivity } from "@/server/activity";
import { ConflictError } from "@/server/errors";
import { listMemberIds } from "@/server/households";
import { notifyUsers } from "@/server/push";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/**
 * The tracked member sends the partner a gentle heads-up ("period in N days"). Once per predicted period.
 * It appears in each other member's activity feed only: no details beyond the day count.
 */
export const POST = defineRoute({ name: "cycle.headsUp", auth: "household", body: headsUpBody }, async ({ household, body }) => {
  const a = await cycleAccess(household);
  requireSubject(a);
  const { forecast } = await forecastFor(a, household.householdId, body.today);
  if (!forecast) throw new ConflictError("Log a period first");
  const sentFor = forecast.nextPeriodOn;
  // Claim the cycle atomically so a double tap sends one heads-up.
  const claimed = await db
    .update(cycleProfiles)
    .set({ headsUpSentFor: sentFor })
    .where(
      and(
        forHousehold(cycleProfiles, household.householdId), eq(cycleProfiles.id, a.profile.id),
        or(isNull(cycleProfiles.headsUpSentFor), ne(cycleProfiles.headsUpSentFor, sentFor)),
      ),
    )
    .returning({ id: cycleProfiles.id });
  if (!claimed.length) throw new ConflictError("A heads-up was already sent for this cycle");
  const days = forecast.daysUntilNextPeriod;
  const title = forecast.today.isPeriod ? "Period started: gentle mode on" : days <= 0 ? "Period expected today" : `Period expected in ${days} day${days === 1 ? "" : "s"}`;
  const partners = (await listMemberIds(household.householdId)).filter((id) => id !== household.userId);
  for (const userId of partners) {
    await recordActivity(household, { kind: "cycle.headsUp", title, iconSlug: "heart", visibleTo: userId });
  }
  // Push to the partner's devices too (same short text, nothing more). Failures never block the heads-up.
  await notifyUsers(partners, { title: "Haven · gentle heads-up", body: title, url: "/cycle?tab=guide", tag: `heads-up-${sentFor}` });
  return { sentFor, daysUntilNextPeriod: days, notified: partners.length };
});
