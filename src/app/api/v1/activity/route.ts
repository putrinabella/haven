import { z } from "zod";
import { and, desc, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { activityLog as a, profiles } from "@/db/schema";
import { defineRoute } from "@/server/route";
import { isoDate } from "@/server/validation";

const query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  /** Cursor: pass the `createdAt` of the last entry you have to get older ones. */
  before: isoDate.optional(),
});

/** The household's recent activity, newest first. Entries private to another member are never returned. */
export const GET = defineRoute({ name: "activity.list", auth: "household", query }, ({ household, query }) =>
  db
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
        query.before ? lt(a.createdAt, query.before) : undefined,
      ),
    )
    .orderBy(desc(a.createdAt), desc(a.id))
    .limit(query.limit),
);
