import { createCrudService } from "@/shared/service/createCrudService";
import type { Memory } from "./memories.types";

/** REST client for /life/memories. */
export const memoriesService = createCrudService<Memory>("/life/memories");
