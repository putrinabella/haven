import { createCrudService } from "@/shared/service/createCrudService";
import type { Unit } from "./units.types";

/** REST client for /beauty/units. */
export const unitsService = createCrudService<Unit>("/beauty/units");
