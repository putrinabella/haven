import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { foodLogs as l, foodPlaces as pl } from "@/features/food/schema";
import { logColumns, placeColumns } from "@/features/food/server/resources";
import { visitBody } from "@/features/food/validation";
import { NotFoundError } from "@/server/errors";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

export const POST = defineRoute(
  {
    name: "food.places.visit",
    auth: "household",
    params: idParam,
    body: visitBody,
  },
  async ({ household, params, body }) => {
    const [place] = await db
      .select({
        id: pl.id,
        name: pl.name,
        isFavorite: pl.isFavorite,
      })
      .from(pl)
      .where(
        and(forHousehold(pl, household.householdId), eq(pl.id, params.id)),
      );

    if (!place) throw new NotFoundError("Place not found");

    const visitedAtExpr = sql`${body.eatenOn}::date::timestamptz`;

    await db
      .update(pl)
      .set({
        status: "visited",
        visitedAt: visitedAtExpr,
        isFavorite: body.isFavorite ?? place.isFavorite,
      })
      .where(and(forHousehold(pl, household.householdId), eq(pl.id, place.id)));

    const logId = crypto.randomUUID();
    await db.insert(l).values({
      id: logId,
      householdId: household.householdId,
      createdBy: household.userId,
      dishName: body.dishName ?? place.name,
      placeName: place.name,
      placeId: place.id,
      kind: "meal",
      eatenOn: body.eatenOn,
      price: body.price ?? null,
      ratingHis: body.ratingHis ?? null,
      ratingHer: body.ratingHer ?? null,
      isFavorite: body.isFavorite ?? false,
      note: body.note ?? null,
    });

    const [updatedPlace] = await db
      .select(placeColumns())
      .from(pl)
      .where(and(forHousehold(pl, household.householdId), eq(pl.id, place.id)));

    const [logEntry] = await db
      .select(logColumns())
      .from(l)
      .where(and(forHousehold(l, household.householdId), eq(l.id, logId)));

    return created({ place: updatedPlace, log: logEntry });
  },
);
