import { createCrudService } from "@/shared/service/createCrudService";
import type { Transfer } from "./transfers.types";

/** REST client for /finance/transfers. */
export const transfersService =
  createCrudService<Transfer>("/finance/transfers");
