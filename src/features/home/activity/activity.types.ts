/** One line of the household activity feed (GET /activity). */
export interface ActivityEntry {
  id: string;
  kind: string;
  title: string;
  iconSlug: string | null;
  actorName: string | null;
  createdAt: string;
}

/** Keyset cursor: the last entry seen. */
export type ActivityCursor = Pick<ActivityEntry, "createdAt" | "id">;
