import { createCrudService } from "@/shared/service/createCrudService";
import type { IncomePlan } from "./income-plans.types";

const crud = createCrudService<IncomePlan>("/finance/income-plans");

/** REST client for /finance/income-plans. */
export const incomePlansService = {
  ...crud,
  /** Records this period's income as received. */
  receive: (id: string, body: unknown) =>
    crud.action("POST", `/${encodeURIComponent(id)}/receive`, body),
  undoReceive: (id: string, receiptId: string) =>
    crud.action(
      "DELETE",
      `/${encodeURIComponent(id)}/receipts/${encodeURIComponent(receiptId)}`,
    ),
};
