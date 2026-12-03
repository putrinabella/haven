import { createCrudService } from "@/shared/service/createCrudService";
import type { Pocket } from "./pockets.types";

/** REST client for /finance/pockets. */
export const pocketsService = createCrudService<Pocket>("/finance/pockets");
