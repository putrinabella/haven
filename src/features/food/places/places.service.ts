import { createCrudService } from "@/shared/service/createCrudService";
import type { Place } from "./places.types";

const crud = createCrudService<Place>("/food/places");

/** REST client for /food/places. */
export const placesService = {
  ...crud,
  /** Marks a wish-list place visited and logs what you ate there. */
  visit: (id: string, body: unknown) =>
    crud.action("POST", `/${encodeURIComponent(id)}/visit`, body),
};
