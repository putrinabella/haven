import { createCrudService } from "@/shared/service/createCrudService";
import type { Task } from "./tasks.types";

/** REST client for /life/tasks. */
export const tasksService = createCrudService<Task>("/life/tasks");
