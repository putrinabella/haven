import { createCrudService } from "@/shared/service/createCrudService";
import type { Recurring } from "./recurring.types";

const crud = createCrudService<Recurring>("/finance/recurring");

/** REST client for /finance/recurring. */
export const recurringService = {
  ...crud,
  /** Posts every recurring transaction due by `today`; returns how many were posted. */
  run: (body: { today: string; tz: string }) =>
    crud.action<{ posted: number }>("POST", "/run", body),
};
