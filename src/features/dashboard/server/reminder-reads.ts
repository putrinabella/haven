import "server-only";
import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { reminderReads } from "@/db/schema";
import type { Reminder } from "./reminders";

type Ctx = { householdId: string; userId: string };
export type ReminderState = "read" | "cleared" | "restored";
export type BellReminder = Reminder & { read: boolean };

const KEEP_DAYS = 90;

/** The bell's list: cleared reminders left out, the rest marked read or new for this member. */
export async function withReadState(ctx: Ctx, list: Reminder[]): Promise<BellReminder[]> {
  if (!list.length) return [];
  const rows = await db
    .select({ key: reminderReads.key, dismissed: reminderReads.dismissed })
    .from(reminderReads)
    .where(and(eq(reminderReads.householdId, ctx.householdId), eq(reminderReads.userId, ctx.userId), inArray(reminderReads.key, list.map((r) => r.key))));
  const seen = new Map(rows.map((r) => [r.key, r.dismissed]));
  return list.filter((r) => seen.get(r.key) !== true).map((r) => ({ ...r, read: seen.has(r.key) }));
}

/**
 * Marks reminders for this member. "read": off the badge (a cleared one stays cleared). "cleared": hidden
 * from the bell. "restored": shown again, as read (the undo of "cleared"). Old rows are pruned.
 */
export async function markReminders(ctx: Ctx, keys: string[], state: ReminderState) {
  const unique = [...new Set(keys)];
  if (unique.length) {
    const dismissed = state === "cleared";
    await db
      .insert(reminderReads)
      .values(unique.map((key) => ({ householdId: ctx.householdId, userId: ctx.userId, key, dismissed })))
      .onConflictDoUpdate({
        target: [reminderReads.householdId, reminderReads.userId, reminderReads.key],
        set: {
          dismissed: state === "read" ? sql`${reminderReads.dismissed}` : sql`excluded.dismissed`,
          updatedAt: sql`now()`,
        },
      });
  }
  await db
    .delete(reminderReads)
    .where(and(eq(reminderReads.userId, ctx.userId), lt(reminderReads.updatedAt, sql`now() - make_interval(days => ${KEEP_DAYS})`)));
  return { count: unique.length };
}
