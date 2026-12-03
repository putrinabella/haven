import { createCrudService } from "@/shared/service/createCrudService";
import type { Intimacy } from "./intimacy.types";

const crud = createCrudService<Intimacy>("/cycle/intimacy");

/** REST client for /cycle/intimacy. There is no PATCH: an edit replaces the entry. */
export const intimacyService = {
  ...crud,
  update: async <R = Intimacy>(id: string, body: Partial<Intimacy>) => {
    await crud.delete(id);
    return crud.create<R>(body);
  },
};
