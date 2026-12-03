import { createCrudService } from "@/shared/service/createCrudService";
import type { Transaction } from "./transactions.types";

/** REST client for /finance/transactions. */
export const transactionsService = createCrudService<Transaction>(
  "/finance/transactions",
);
