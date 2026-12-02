import "server-only";
import { and, asc, count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { householdMembers, households, profiles, userSettings } from "@/db/schema";
import { NotFoundError, ValidationError } from "./errors";

export async function countOwners(householdId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(householdMembers)
    .where(and(eq(householdMembers.householdId, householdId), eq(householdMembers.role, "owner")));
  return row?.n ?? 0;
}

export async function getActiveHousehold(householdId: string) {
  const [h] = await db
    .select()
    .from(households)
    .where(and(eq(households.id, householdId), isNull(households.deletedAt)))
    .limit(1);
  if (!h) throw new NotFoundError("Household not found");
  return h;
}

export async function getMember(householdId: string, userId: string) {
  const [m] = await db
    .select()
    .from(householdMembers)
    .where(and(eq(householdMembers.householdId, householdId), eq(householdMembers.userId, userId)))
    .limit(1);
  if (!m) throw new NotFoundError("Member not found");
  return m;
}

/** The profile row, created lazily from the auth user on first read so every user always has one. */
export async function ensureProfile(user: { id: string; name?: string | null; email?: string | null }) {
  const fallback = (user.name?.trim() || user.email?.split("@")[0] || "Member").slice(0, 120);
  await db.insert(profiles).values({ id: user.id, displayName: fallback }).onConflictDoNothing();
  const [p] = await db.select().from(profiles).where(eq(profiles.id, user.id)).limit(1);
  return p!;
}

export async function ensureSettings(userId: string) {
  await db.insert(userSettings).values({ userId }).onConflictDoNothing();
  const [s] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
  return s!;
}

/** Member user ids in a stable order (join date): chore turns rotate in this order. */
export async function listMemberIds(householdId: string): Promise<string[]> {
  const rows = await db
    .select({ userId: householdMembers.userId })
    .from(householdMembers)
    .where(eq(householdMembers.householdId, householdId))
    .orderBy(asc(householdMembers.joinedAt), asc(householdMembers.userId));
  return rows.map((r) => r.userId);
}

/** A user id in a request body must belong to this household. */
export async function assertMember(
  householdId: string,
  userId: unknown,
  field: string,
): Promise<void> {
  if (typeof userId !== "string" || !userId) return;
  const [m] = await db
    .select({ u: householdMembers.userId })
    .from(householdMembers)
    .where(
      and(
        eq(householdMembers.householdId, householdId),
        eq(householdMembers.userId, userId),
      ),
    )
    .limit(1);
  if (!m) {
    throw new ValidationError("Invalid reference", {
      [field]: ["Not a member of this household"],
    });
  }
}
