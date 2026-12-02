import { z } from "zod";
import { and, desc, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { activityLog as a, profiles } from "@/db/schema";
import { defineRoute } from "@/server/route";
import { id, isoDate } from "@/server/validation";

const query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  /** Cursor: pass the `createdAt` of the last entry you have to get older ones. */
  before: isoDate.optional(),
  /** With `before`: the `id` of that last entry, so entries sharing its timestamp are not skipped. */
  beforeId: id.optional(),
});

/** createdAt as the client sees it (JSON keeps milliseconds, Postgres keeps microseconds). */
const ms = sql`date_trunc('milliseconds', ${a.createdAt})`;

/** The household's recent activity, newest first. Entries private to another member are never returned. */
export const GET = defineRoute({ name: "activity.list", auth: "household", query }, ({ household, query }) => {
  // Bound as a UTC string, the same way Drizzle writes created_at, whatever the server's time zone.
  const before = query.before && sql`${query.before.toISOString()}::timestamp`;
  return db
    .select({
      id: a.id, kind: a.kind, title: a.title, iconSlug: a.iconSlug, entityType: a.entityType, entityId: a.entityId,
      actorId: a.actorId, actorName: profiles.displayName, createdAt: a.createdAt,
    })
    .from(a)
    .leftJoin(profiles, eq(profiles.id, a.actorId))
    .where(
      and(
        eq(a.householdId, household.householdId),
        or(isNull(a.visibleTo), eq(a.visibleTo, household.userId)),
        before
          ? query.beforeId
            ? or(lt(ms, before), and(eq(ms, before), lt(a.id, query.beforeId)))
            : lt(ms, before)
          : undefined,
      ),
    )
    .orderBy(desc(ms), desc(a.id))
    .limit(query.limit);
});
