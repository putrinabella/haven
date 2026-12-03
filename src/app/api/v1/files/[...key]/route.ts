import { get } from "@vercel/blob";
import { and, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { db } from "@/db";
import { householdMembers } from "@/db/schema";
import { NotFoundError } from "@/server/errors";
import { defineRoute } from "@/server/route";
import { BLOB_ROOT, parsePhotoKey, type PhotoOwner } from "@/server/upload-core";

const other = alias(householdMembers, "other");

/** Household photos: members of that household. Avatars: the user, and anyone sharing a household with them. */
async function canSee(viewerId: string, owner: PhotoOwner): Promise<boolean> {
  if (owner.scope === "user") {
    if (owner.id === viewerId) return true;
    const [row] = await db
      .select({ h: householdMembers.householdId })
      .from(householdMembers)
      .innerJoin(other, eq(other.householdId, householdMembers.householdId))
      .where(and(eq(householdMembers.userId, viewerId), eq(other.userId, owner.id)))
      .limit(1);
    return Boolean(row);
  }
  const [row] = await db
    .select({ h: householdMembers.householdId })
    .from(householdMembers)
    .where(and(eq(householdMembers.householdId, owner.id), eq(householdMembers.userId, viewerId)))
    .limit(1);
  return Boolean(row);
}

/**
 * Serves a private photo to someone allowed to see it. Anyone else gets the same 404 as a missing
 * photo, so a path reveals nothing. Names are random UUIDs and never change, so browsers may keep
 * their copy for a long time (privately, not in shared caches).
 */
export const GET = defineRoute(
  { name: "files.get", auth: "user", params: z.object({ key: z.array(z.string()).min(1).max(8) }), rateLimit: { limit: 600, windowSeconds: 60 } },
  async ({ user, params }) => {
    const key = params.key.join("/");
    const owner = parsePhotoKey(key);
    if (!owner || !(await canSee(user.id, owner))) throw new NotFoundError("Photo not found");

    const result = await get(BLOB_ROOT + key, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) throw new NotFoundError("Photo not found");
    return new Response(result.stream, {
      headers: {
        "content-type": result.blob.contentType,
        "cache-control": "private, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
      },
    });
  },
);
