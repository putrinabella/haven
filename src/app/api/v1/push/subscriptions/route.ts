import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { AppError } from "@/server/errors";
import { pushConfigured } from "@/server/push";
import { defineRoute, noContent } from "@/server/route";

const subscribeBody = z.object({
  endpoint: z.url().startsWith("https://").max(2000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
  /** The device's IANA zone (Intl.DateTimeFormat().resolvedOptions().timeZone). */
  timeZone: z.string().min(1).max(64).default("UTC"),
});
const unsubscribeBody = z.object({ endpoint: z.url().max(2000) });

/**
 * Saves this device's push subscription for the signed-in user (re-subscribing the same device updates
 * it). The daily digest is built for the household that is active now.
 */
export const POST = defineRoute(
  {
    name: "push.subscribe",
    auth: "household",
    body: subscribeBody,
    rateLimit: { limit: 20, windowSeconds: 3600 },
  },
  async ({ household, body, request }) => {
    if (!pushConfigured())
      throw new AppError(
        503,
        "push_not_configured",
        "Push notifications are not set up on this server",
      );
    const values = {
      userId: household.userId,
      householdId: household.householdId,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
      timeZone: body.timeZone,
      userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    };
    await db
      .insert(pushSubscriptions)
      .values(values)
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: { ...values, lastDigestOn: null },
      });
    return { subscribed: true };
  },
);

/** Removes this device's subscription (only the caller's own). */
export const DELETE = defineRoute(
  { name: "push.unsubscribe", body: unsubscribeBody },
  async ({ user, body }) => {
    await db
      .delete(pushSubscriptions)
      .where(
        and(
          eq(pushSubscriptions.userId, user.id),
          eq(pushSubscriptions.endpoint, body.endpoint),
        ),
      );
    return noContent();
  },
);
