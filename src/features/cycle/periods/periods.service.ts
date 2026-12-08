import { createCrudService } from "@/shared/service/createCrudService";
import type { Period } from "./periods.types";

/** REST client for /cycle/periods. */
export const periodsService = createCrudService<Period>("/cycle/periods");
