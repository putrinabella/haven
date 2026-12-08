import { resourceClient } from "@/shared/service/resourceClient";
import type { TrashItem } from "./trash.types";

type Ref = Pick<TrashItem, "path" | "id">;

/** REST client for /trash: what is in it, bringing one thing back, erasing one thing for good. */
export const trashService = {
  getAll: () => resourceClient.get<TrashItem[]>("/trash"),
  restore: ({ path, id }: Ref) =>
    resourceClient.send("POST", "/trash/restore", { path, id }),
  /** Owner only, irreversible. */
  purge: ({ path, id }: Ref) =>
    resourceClient.send("POST", "/trash/purge", { path, id }),
};
