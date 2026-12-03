import { createCrudService } from "@/shared/service/createCrudService";
import type { Store } from "./stores.types";

/** REST client for /beauty/stores. */
export const storesService = createCrudService<Store>("/beauty/stores");
