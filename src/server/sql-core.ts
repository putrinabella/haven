import { sql, type SQL } from "drizzle-orm";

/**
 * Use for every correlated subquery that goes in a select list.
 *
 * When a select reads from ONE table, Drizzle drops the table name from the columns at the top level of
 * each selected SQL, subqueries included: `(select count(*) from units where units.product_id =
 * products.id)` becomes `... where "product_id" = "id"`, and "id" then means the unit's own id (the count
 * is always 0). Columns in a NESTED SQL keep their table name, so wrapping the subquery once fixes it.
 */
export const subquery = <T>(q: SQL<T>): SQL<T> => sql<T>`${q}`;
