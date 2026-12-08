import { createCrudService } from "@/shared/service/createCrudService";
import type { Bill } from "./bills.types";

const crud = createCrudService<Bill>("/finance/bills");

/** REST client for /finance/bills. */
export const billsService = {
  ...crud,
  /** Marks this (or the next) period paid, optionally recording the expense. */
  pay: (id: string, body: unknown) =>
    crud.action("POST", `/${encodeURIComponent(id)}/pay`, body),
  undoPay: (id: string, paymentId: string) =>
    crud.action(
      "DELETE",
      `/${encodeURIComponent(id)}/payments/${encodeURIComponent(paymentId)}`,
    ),
};
