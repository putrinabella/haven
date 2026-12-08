import { createCrudService } from "@/shared/service/createCrudService";
import type { LifeEvent } from "./events.types";

/** REST client for /life/events. */
export const eventsService = createCrudService<LifeEvent>("/life/events");
