import { createCrudService } from "@/shared/service/createCrudService";
import type { Goal } from "./goals.types";

const crud = createCrudService<Goal>("/finance/goals");

/** REST client for /finance/goals. */
export const goalsService = {
  ...crud,
  /** Adds money to a savings goal. */
  contribute: (id: string, body: unknown) =>
    crud.action("POST", `/${encodeURIComponent(id)}/contributions`, body),
};
