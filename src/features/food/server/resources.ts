import "server-only";
import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { assertOwnedRef, defineCrud } from "@/server/crud";
import { foodLogs as l, foodPantryItems as pa, foodPlaces as pl } from "../schema";
import { logCreate, logQuery, logUpdate, pantryCreate, pantryUpdate, placeCreate, placeQuery, placeUpdate } from "../validation";

export const logColumns = () => ({
  id: l.id, dishName: l.dishName, placeName: l.placeName, placeId: l.placeId, kind: l.kind,
  eatenOn: l.eatenOn, price: l.price, priceLevel: l.priceLevel, rating: l.rating, tags: l.tags, photoUrl: l.photoUrl,
  note: l.note, createdAt: l.createdAt,
});

export const logs = defineCrud({
  name: "food.logs",
  label: "Food log entry",
  table: l,
  columns: logColumns,
  create: logCreate,
  update: logUpdate,
  query: logQuery,
  paginate: true,
  filter: (q) =>
    and(
      q.kind ? eq(l.kind, q.kind) : undefined,
      q.minRating ? gte(l.rating, q.minRating) : undefined,
      q.tag ? sql`${q.tag} = any(${l.tags})` : undefined,
    ),
  orderBy: () => [desc(l.eatenOn), desc(l.createdAt)],
  check: ({ householdId }, input) => assertOwnedRef(pl, householdId, input.placeId as string | null | undefined, "placeId", "Place"),
  activity: { iconSlug: "fork-knife", created: (r) => `${r.dishName} logged` },
});

export const placeColumns = () => ({
  id: pl.id, name: pl.name, cuisine: pl.cuisine, area: pl.area, mustTry: pl.mustTry,
  status: pl.status, visitedAt: pl.visitedAt, createdAt: pl.createdAt,
});

export const places = defineCrud({
  name: "food.places",
  label: "Place",
  table: pl,
  columns: placeColumns,
  create: placeCreate,
  update: placeUpdate,
  query: placeQuery,
  filter: (q) => (q.status ? eq(pl.status, q.status) : undefined),
  orderBy: () => [asc(pl.status), asc(pl.name)],
  activity: { iconSlug: "map-pin", created: (r) => `Want to visit: ${r.name}` },
});

export const pantryColumns = () => ({
  id: pa.id, name: pa.name, quantity: pa.quantity, category: pa.category, expiresOn: pa.expiresOn, note: pa.note, createdAt: pa.createdAt,
});

/** Create, get, update, delete. The list is hand written: it needs the client's `today` for days left. */
export const pantry = defineCrud({
  name: "food.pantry",
  label: "Pantry item",
  table: pa,
  columns: pantryColumns,
  create: pantryCreate,
  update: pantryUpdate,
  orderBy: () => [sql`${pa.expiresOn} asc nulls last`, asc(pa.name)],
  activity: { iconSlug: "basket", created: (r) => `Pantry: ${r.name} added` },
});

