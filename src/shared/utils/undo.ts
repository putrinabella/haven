/**
 * API collections whose deletes can be undone (POST /api/v1/restore). Shared by the restore route
 * and the client, which only offers "Batal" for these.
 */
export const UNDOABLE = [
  "/beauty/brands",
  "/beauty/units",
  "/beauty/products",
  "/beauty/wishlist",
  "/beauty/categories",
  "/finance/income-plans",
  "/finance/bills",
  "/finance/goals",
  "/finance/transactions",
  "/finance/pockets",
  "/finance/categories",
  "/finance/accounts",
  "/finance/transfers",
  "/finance/recurring",
  "/food/places",
  "/food/recipes",
  "/food/logs",
  "/food/pantry",
  "/life/chores",
  "/life/tasks",
  "/life/notes",
  "/life/events",
  "/life/buy-items",
  "/life/memories",
] as const;
export type UndoablePath = (typeof UNDOABLE)[number];
export const isUndoable = (path: string): path is UndoablePath =>
  (UNDOABLE as readonly string[]).includes(path);
