import { createCrudService } from "@/shared/service/createCrudService";
import type { Chore, ChoreDone, ChoreWeek } from "./chores.types";

const crud = createCrudService<Chore>("/life/chores");

/** REST client for /life/chores. */
export const choresService = {
  ...crud,
  week: (from: string, to: string) =>
    crud.get<ChoreWeek>("/week", { from, to }),
  history: (limit = 15) => crud.get<ChoreDone[]>("/history", { limit }),
  done: (id: string, doneOn: string) =>
    crud.action("POST", `/${encodeURIComponent(id)}/done`, { doneOn }),
  undoDone: (completionId: string) =>
    crud.action("DELETE", `/completions/${encodeURIComponent(completionId)}`),
  thank: (completionId: string) =>
    crud.action(
      "POST",
      `/completions/${encodeURIComponent(completionId)}/thanks`,
    ),
};
