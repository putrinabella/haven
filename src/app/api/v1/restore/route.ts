import { z } from "zod";
import { products, productUnits, stores, wishlist } from "@/features/beauty/server/resources";
import { bills } from "@/features/finance/server/bills";
import { incomePlans } from "@/features/finance/server/income";
import { recurring } from "@/features/finance/server/recurring";
import { accounts, categories, goals, pockets, transactions, transfers } from "@/features/finance/server/resources";
import { recipes } from "@/features/food/server/recipes";
import { logs, pantry, places } from "@/features/food/server/resources";
import { chores } from "@/features/life/server/chores";
import { buyItems, events, memories, notes, tasks } from "@/features/life/server/resources";
import { defineRoute } from "@/server/route";
import { UNDOABLE, type UndoablePath } from "@/shared/utils/undo";

const CRUD: Record<UndoablePath, { restore: (ctx: { householdId: string; userId: string }, id: string) => Promise<unknown> }> = {
  "/beauty/stores": stores,
  "/beauty/units": productUnits,
  "/beauty/products": products,
  "/beauty/wishlist": wishlist,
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

const body = z.object({ path: z.enum(UNDOABLE), id: z.uuid() });

/** Undo a delete from the last few minutes ("Dihapus · Batal"). Returns the restored row. */
export const POST = defineRoute({ name: "restore", auth: "household", body }, ({ household, body }) =>
  CRUD[body.path].restore({ householdId: household.householdId, userId: household.userId }, body.id),
);
