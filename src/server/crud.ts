import "server-only";
import { and, count, eq, ilike, or, type SQL } from "drizzle-orm";
import type { AnyPgColumn, PgTable, SelectedFields } from "drizzle-orm/pg-core";
import { z } from "zod";
import { db } from "@/db";
import { recordActivity } from "./activity";
import { ConflictError, NotFoundError, ValidationError } from "./errors";
import { isUniqueViolation } from "./db-errors";
import { created, defineRoute, noContent, paginated } from "./route";
import { forHousehold, softDeleteValues } from "./soft-delete";

export type CrudTable = PgTable & {
  id: AnyPgColumn;
  householdId: AnyPgColumn;
  deletedAt: AnyPgColumn;
  deletedBy: AnyPgColumn;
};

type Row = Record<string, unknown>;
type Ctx = { householdId: string; userId: string };
/** Extra statements run in the same batch as a soft delete (a query builder such as `db.update(...)`). */
type BatchStatement = unknown;

export interface CrudConfig<
  T extends CrudTable,
  C extends z.ZodType,
  U extends z.ZodType,
  Q extends z.ZodType | undefined,
> {
  /** Stable name, e.g. "beauty.products": rate-limit bucket and log label. */
  name: string;
  /** Singular label used in error messages, e.g. "Product". */
  label: string;
  table: T;
  /** What the API returns. A function so SQL-derived columns are built lazily. Never include deletedBy. */
  columns: () => SelectedFields;
  create: C;
  update: U;
  /** List filters. With `paginate` it must also contain page and size (see pageQuery). */
  query?: Q;
  /** Optional columns matched with case-insensitive `ilike` when `query.search` is provided. */
  searchableColumns?: () => AnyPgColumn[];
  filter?: (
    q: NonNullable<Q> extends z.ZodType ? z.infer<NonNullable<Q>> : never,
  ) => SQL | undefined;
  orderBy: () => (SQL | AnyPgColumn)[];
  paginate?: boolean;
  /** Message for a unique-index violation (duplicate name). */
  conflictMessage?: string;
  /**
   * Cross-row checks (references belong to this household, ...). Runs on create and update with the input;
   * on update `current` is the row as the API returns it (PATCH bodies are partial). It may return extra
   * values to store (e.g. an owner forced to the caller).
   */
  check?: (ctx: Ctx, input: Row, current?: Row) => Promise<void | Row>;
  /** Throw ConflictError here to refuse deleting a row that other rows still depend on. */
  canDelete?: (ctx: Ctx, id: string) => Promise<void>;
  /** Statements soft-deleting dependent rows; they run in one batch with the delete itself. */
  cascade?: (ctx: Ctx, id: string, deleted: Row) => BatchStatement[];
  /** Maps the validated input to table values (derived fields such as done -> completedAt). */
  toRow?: (input: Row, ctx: { userId: string }) => Row;
  /**
   * Extra row filter for the viewing member (e.g. private rows only their owner sees). Applied to every
   * read and write, so another member's private row is a plain 404.
   */
  visible?: (userId: string) => SQL;
  /** Adds a "created" entry to the household activity feed (kind `${name}.created`). */
  activity?: { iconSlug: string; created: (row: Row) => string };
}

/** `%text%` with LIKE wildcards escaped, so searching "50%" looks for the text "50%". */
export const containsPattern = (text: string) =>
  `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * Standard REST resource for a household-owned, soft-deletable table:
 *   collection: GET (list) + POST     item: GET + PATCH + DELETE (soft)
 * Everything goes through defineRoute (auth, CSRF, rate limit, validation, envelope) and every query is
 * scoped by forHousehold, so an id from another household is a 404. Route files only re-export:
 *   export const { GET, POST } = things.collection;
 */
export function defineCrud<
  T extends CrudTable,
  C extends z.ZodType,
  U extends z.ZodType,
  Q extends z.ZodType | undefined = undefined,
>(cfg: CrudConfig<T, C, U, Q>) {
  const table: CrudTable = cfg.table; // widened on purpose: Drizzle's conditional types do not resolve on a generic T
  const idParam = z.object({ id: z.uuid() });
  const sizeOf = (q: unknown) => q as { page: number; size: number };

  const scoped = (ctx: Ctx) =>
    and(forHousehold(table, ctx.householdId), cfg.visible?.(ctx.userId));

  const one = async (ctx: Ctx, id: string): Promise<Row> => {
    const [row] = await db
      .select(cfg.columns())
      .from(table)
      .where(and(scoped(ctx), eq(table.id, id)))
      .limit(1);
    if (!row) throw new NotFoundError(`${cfg.label} not found`);
    return row as Row;
  };

  const write = async <R>(fn: () => Promise<R>): Promise<R> => {
    try {
      return await fn();
    } catch (e) {
      if (isUniqueViolation(e))
        throw new ConflictError(
          cfg.conflictMessage ?? `${cfg.label} already exists`,
        );
      throw e;
    }
  };

  const valuesFor = async (ctx: Ctx, input: Row, current?: Row) => {
    const extra = (await cfg.check?.(ctx, input, current)) ?? {};
    const values = cfg.toRow ? cfg.toRow(input, ctx) : input;
    return { ...values, ...extra };
  };

  const searchFilter = (query: unknown) => {
    const search = (query as { search?: unknown } | undefined)?.search;
    const text = typeof search === "string" ? search.trim() : "";
    const cols = cfg.searchableColumns?.() ?? [];
    if (!text || !cols.length) return undefined;
    const like = containsPattern(text);
    return or(...cols.map((col) => ilike(col, like)));
  };

  const collection = {
    GET: defineRoute(
      { name: `${cfg.name}.list`, auth: "household", query: cfg.query as Q },
      async ({ household, query }) => {
        const where = and(
          scoped(household),
          searchFilter(query),
          cfg.filter ? cfg.filter(query as never) : undefined,
        );
        const order = cfg.orderBy();

        if (cfg.paginate) {
          const { page, size } = sizeOf(query);
          const [total] = await db
            .select({ n: count() })
            .from(table)
            .where(where);
          const items = await db
            .select(cfg.columns())
            .from(table)
            .where(where)
            .orderBy(...order)
            .limit(size)
            .offset((page - 1) * size);
          return paginated(items, total?.n ?? 0, page, size);
        }

        // Not paginated: a hard cap protects the server, lists this small are meant to be read whole.
        return db
          .select(cfg.columns())
          .from(table)
          .where(where)
          .orderBy(...order)
          .limit(500);
      },
    ),

    POST: defineRoute(
      { name: `${cfg.name}.create`, auth: "household", body: cfg.create },
      async ({ household, body }) => {
        const ctx = {
          householdId: household.householdId,
          userId: household.userId,
        };
        const values = await valuesFor(ctx, body as Row);
        const [row] = await write(() =>
          db
            .insert(table)
            .values({
              ...values,
              householdId: ctx.householdId,
              createdBy: ctx.userId,
            } as never)
            .returning({ id: table.id }),
        );
        const out = await one(ctx, (row as { id: string }).id);
        if (cfg.activity) {
          await recordActivity(ctx, {
            kind: `${cfg.name}.created`,
            title: cfg.activity.created(out),
            iconSlug: cfg.activity.iconSlug,
            entityType: cfg.name,
            entityId: out.id as string,
          });
        }
        return created(out);
      },
    ),
  };

  const item = {
    GET: defineRoute(
      { name: `${cfg.name}.get`, auth: "household", params: idParam },
      ({ household, params }) => one(household, params.id),
    ),

    PATCH: defineRoute(
      {
        name: `${cfg.name}.update`,
        auth: "household",
        params: idParam,
        body: cfg.update,
      },
      async ({ household, params, body }) => {
        const ctx = {
          householdId: household.householdId,
          userId: household.userId,
        };
        const current = await one(ctx, params.id);
        const values = await valuesFor(ctx, body as Row, current);
        await write(() =>
          db
            .update(table)
            .set(values as never)
            .where(and(scoped(ctx), eq(table.id, params.id))),
        );
        return one(ctx, params.id);
      },
    ),

    DELETE: defineRoute(
      { name: `${cfg.name}.delete`, auth: "household", params: idParam },
      async ({ household, params }) => {
        const ctx = {
          householdId: household.householdId,
          userId: household.userId,
        };
        const current = await one(ctx, params.id);
        await cfg.canDelete?.(ctx, params.id);
        const main = db
          .update(table)
          .set(softDeleteValues(household) as never)
          .where(and(scoped(ctx), eq(table.id, params.id)));
        const extra = cfg.cascade?.(ctx, params.id, current) ?? [];
        if (extra.length) await db.batch([main, ...extra] as never);
        else await main;
        return noContent();
      },
    ),
  };

  return { collection, item };
}

/** A foreign key proves a row exists, not that it belongs to THIS household. Use in `check`. */
export async function assertOwnedRef(
  table: CrudTable,
  householdId: string,
  id: string | null | undefined,
  field: string,
  label: string,
): Promise<void> {
  if (!id) return;
  const [row] = await db
    .select({ id: table.id })
    .from(table)
    .where(and(forHousehold(table, householdId), eq(table.id, id)))
    .limit(1);
  if (!row)
    throw new ValidationError("Invalid reference", {
      [field]: [`${label} not found in this household`],
    });
}
