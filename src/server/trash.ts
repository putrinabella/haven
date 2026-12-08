import "server-only";
import { brands, customCategories, products, productUnits, wishlist } from "@/features/beauty/server/resources";
import { bills } from "@/features/finance/server/bills";
import { incomePlans } from "@/features/finance/server/income";
import { recurring } from "@/features/finance/server/recurring";
import { accounts, categories, goals, pockets, transactions, transfers } from "@/features/finance/server/resources";
import { recipes } from "@/features/food/server/recipes";
import { logs, pantry, places } from "@/features/food/server/resources";
import { chores } from "@/features/life/server/chores";
import { buyItems, events, memories, notes, tasks } from "@/features/life/server/resources";
import { UNDOABLE, type UndoablePath } from "@/shared/utils/undo";

type Ctx = { householdId: string; userId: string };
type TrashRow = { id: string; title: string | null; amount: string | null; deletedAt: Date; deletedBy: string | null };

/** What the trash can do with one kind of deleted thing. Every undoable collection has an entry. */
interface TrashResource {
  restore: (ctx: Ctx, id: string, opts?: { anyAge?: boolean }) => Promise<unknown>;
  trashed: (ctx: Ctx) => Promise<TrashRow[]>;
  purgeOne: (ctx: Ctx, id: string) => Promise<void>;
}

export const TRASH: Record<UndoablePath, TrashResource> = {
  "/beauty/brands": brands,
  "/beauty/units": productUnits,
  "/beauty/products": products,
  "/beauty/wishlist": wishlist,
  "/beauty/categories": customCategories,
  "/finance/income-plans": incomePlans,
  "/finance/bills": bills,
  "/finance/goals": goals,
  "/finance/transactions": transactions,
  "/finance/pockets": pockets,
  "/finance/categories": categories,
  "/finance/accounts": accounts,
  "/finance/transfers": transfers,
  "/finance/recurring": recurring,
  "/food/places": places,
  "/food/recipes": recipes,
  "/food/logs": logs,
  "/food/pantry": pantry,
  "/life/chores": chores,
  "/life/tasks": tasks,
  "/life/notes": notes,
  "/life/events": events,
  "/life/buy-items": buyItems,
  "/life/memories": memories,
};

/** Upper bound of the whole trash list; the oldest beyond it show up once newer ones are dealt with. */
export const MAX_TRASH_ITEMS = 500;

/** Everything in this household's trash that the member may see, newest first. */
export async function listTrash(ctx: Ctx) {
  const lists = await Promise.all(
    UNDOABLE.map(async (path) => (await TRASH[path].trashed(ctx)).map((row) => ({ path, ...row }))),
  );
  return lists
    .flat()
    .sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime())
    .slice(0, MAX_TRASH_ITEMS);
}
