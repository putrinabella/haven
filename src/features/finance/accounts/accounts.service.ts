import { createCrudService } from "@/shared/service/createCrudService";
import type { Account } from "./accounts.types";

/** REST client for /finance/accounts. */
export const accountsService = createCrudService<Account>("/finance/accounts");
