import { createCrudService } from "@/shared/service/createCrudService";
import type { Chore, ChoreBalance, ChoreDone } from "./chores.types";

const crud = createCrudService<Chore>("/life/chores");

/** REST client for /life/chores. */
export const choresService = {
  ...crud,
  balance: (from: string, to: string) =>
    crud.get<ChoreBalance>("/balance", { from, to }),
  history: (limit = 15) => crud.get<ChoreDone[]>("/history", { limit }),
  done: (id: string, doneOn: string) =>
    crud.action("POST", `/${encodeURIComponent(id)}/done`, { doneOn }),
  undoDone: (completionId: string) =>
    crud.action("DELETE", `/completions/${encodeURIComponent(completionId)}`),
};
