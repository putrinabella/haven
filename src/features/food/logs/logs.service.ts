import { createCrudService } from "@/shared/service/createCrudService";
import type { FoodLog } from "./logs.types";

/** REST client for /food/logs. */
export const logsService = createCrudService<FoodLog>("/food/logs");
