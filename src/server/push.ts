import "server-only";
import { and, eq, inArray, isNull, ne, or } from "drizzle-orm";
import webpush from "web-push";
import { db } from "@/db";
import { householdMembers, profiles, pushSubscriptions, userSettings, type ReminderPrefs } from "@/db/schema";
import { buildReminders } from "@/features/dashboard/server/reminders";
import { buildDigest, isGone, localDay, partnerPush, type PushPayload } from "./push-core";
import { resolveHousehold } from "./tenancy";

export type { PushPayload } from "./push-core";

type Subscription = typeof pushSubscriptions.$inferSelect;

/**
 * VAPID keys identify this server to the browsers' push services. Generate once with
 * `bunx web-push generate-vapid-keys` and set NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and
 * VAPID_SUBJECT (a mailto: or https: contact). Without them push is simply off.
 */
let configured: boolean | null = null;
export function pushConfigured(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (configured = false);
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@localhost",
    pub,
    priv,
  );
  return (configured = true);
}

/** Sends to one device. Deletes the row when the device is gone. Returns whether it was delivered. */
async function sendTo(
  sub: Subscription,
  payload: PushPayload,
): Promise<boolean> {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 12 },
    );
    return true;
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (isGone(status))
      await db
        .delete(pushSubscriptions)
        .where(eq(pushSubscriptions.id, sub.id));
    else console.error("[push] send failed", status, (e as Error).message);
    return false;
  }
}

/** Users who switched notifications off in settings get nothing. Missing settings row = on. */
const notificationsOn = or(
  isNull(userSettings.notificationsEnabled),
  eq(userSettings.notificationsEnabled, true),
);

/** Sends to every device of the given users (e.g. the partner after a cycle heads-up). Never throws. */
export async function notifyUsers(
  userIds: string[],
  payload: PushPayload,
): Promise<number> {
  if (!userIds.length || !pushConfigured()) return 0;
  try {
    const subs = await db
      .select({ s: pushSubscriptions })
      .from(pushSubscriptions)
      .leftJoin(userSettings, eq(userSettings.userId, pushSubscriptions.userId))
      .where(and(inArray(pushSubscriptions.userId, userIds), notificationsOn));
    const sent = await Promise.all(subs.map(({ s }) => sendTo(s, payload)));
    return sent.filter(Boolean).length;
  } catch (e) {
    console.error("[push] notifyUsers failed", e);
    return 0;
  }
}

/**
 * Tells the other household members what the actor just did (see partnerPush for which kinds), unless
 * they turned "partner activity" off. Never throws.
 */
export async function notifyPartners(
  ctx: { householdId: string; userId: string },
  entry: { kind: string; title: string; visibleTo?: string | null },
): Promise<void> {
  if (!pushConfigured()) return;
  try {
    const [actor] = await db
      .select({ name: profiles.displayName })
      .from(profiles)
      .where(eq(profiles.id, ctx.userId))
      .limit(1);
    const payload = partnerPush(entry, actor?.name ?? null);
    if (!payload) return;
    const others = await db
      .select({ userId: householdMembers.userId, reminders: userSettings.reminders })
      .from(householdMembers)
      .leftJoin(userSettings, eq(userSettings.userId, householdMembers.userId))
      .where(and(eq(householdMembers.householdId, ctx.householdId), ne(householdMembers.userId, ctx.userId)));
    const wanted = others
      .filter((o) => (o.reminders as ReminderPrefs | null)?.partner_activity !== false)
      .map((o) => o.userId);
    await notifyUsers(wanted, payload);
  } catch (e) {
    console.error("[push] notifyPartners failed", e);
  }
}

/** Test notification to the caller's own devices: how many are registered and how many it reached. */
export async function notifySelf(
  userId: string,
  payload: PushPayload,
): Promise<{ devices: number; sent: number }> {
  if (!pushConfigured()) return { devices: 0, sent: 0 };
  const subs = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));
  const sent = await Promise.all(subs.map((s) => sendTo(s, payload)));
  return { devices: subs.length, sent: sent.filter(Boolean).length };
}

/**
 * The daily reminder digest. Run by a scheduler (GET /api/v1/push/dispatch). Each device gets at most one
 * digest per local day; the reminders are built once per user, household and day.
 */
export async function dispatchDailyDigests(
  now = new Date(),
): Promise<{ devices: number; sent: number; skipped: number }> {
  if (!pushConfigured()) return { devices: 0, sent: 0, skipped: 0 };
  const rows = await db
    .select({ s: pushSubscriptions })
    .from(pushSubscriptions)
    .leftJoin(userSettings, eq(userSettings.userId, pushSubscriptions.userId))
    .where(notificationsOn);

  const digests = new Map<string, Promise<PushPayload | null>>();
  let sent = 0;
  let skipped = 0;
  for (const { s } of rows) {
    const today = localDay(now, s.timeZone);
    if (s.lastDigestOn === today) {
      skipped++;
      continue;
    }
    const key = `${s.userId}|${s.householdId ?? ""}|${today}|${s.timeZone}`;
    if (!digests.has(key)) {
      digests.set(
        key,
        (async () => {
          try {
            const ctx = await resolveHousehold(s.userId, {
              requestedId: s.householdId,
            });
            return buildDigest(
              await buildReminders(ctx, today, s.timeZone),
              today,
            );
          } catch {
            return null; // no household any more, or a reminder source failed: skip this user today
          }
        })(),
      );
    }
    const payload = await digests.get(key)!;
    // Claim the day first so overlapping runs cannot send twice.
    const claimed = await db
      .update(pushSubscriptions)
      .set({ lastDigestOn: today })
      .where(
        and(
          eq(pushSubscriptions.id, s.id),
          or(
            isNull(pushSubscriptions.lastDigestOn),
            ne(pushSubscriptions.lastDigestOn, today),
          ),
        ),
      )
      .returning({ id: pushSubscriptions.id });
    if (!claimed.length || !payload) {
      skipped++;
      continue;
    }
    if (await sendTo(s, payload)) sent++;
  }
  return { devices: rows.length, sent, skipped };
}
