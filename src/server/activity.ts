import "server-only";
import { after } from "next/server";
import { db } from "@/db";
import { activityLog } from "@/db/schema";

export interface ActivityEntry {
  /** Stable machine key, e.g. "food.log.created". */
  kind: string;
  /** Human snapshot shown in the feed ("Soto Betawi logged"). Truncated to 200 chars. */
  title: string;
  iconSlug?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  /** Only this member sees the entry (private pockets and accounts, personal cycle data). */
  visibleTo?: string | null;
}

/**
 * Appends to the household activity feed. Best effort: the feed is a convenience, so a failure is logged
 * and swallowed instead of failing the request that already did its real work.
 */
export async function recordActivity(ctx: { householdId: string; userId: string }, entry: ActivityEntry): Promise<void> {
  try {
    await db.insert(activityLog).values({
      householdId: ctx.householdId,
      actorId: ctx.userId,
      kind: entry.kind.slice(0, 60),
      title: entry.title.slice(0, 200),
      iconSlug: entry.iconSlug ?? null,
      entityType: entry.entityType ?? null,
      entityId: entry.entityId ?? null,
      visibleTo: entry.visibleTo ?? null,
    });
  } catch (e) {
    console.error("[activity]", entry.kind, e);
    return;
  }
  // Push the partner after the response is sent, so the tap that caused it stays fast.
  const send = async () => (await import("./push")).notifyPartners(ctx, entry);
  try {
    after(send);
  } catch {
    void send(); // outside a request (scripts, tests): just fire it
  }
}
