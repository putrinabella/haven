import { resourceClient } from "@/shared/service/resourceClient";
import type { CareItem } from "./care.types";

/** REST client for /cycle/care: the partner's care checklist for this cycle. */
export const careService = {
  check: (item: CareItem, body: { cycleKey: string; checked: boolean }) =>
    resourceClient.send("PUT", `/cycle/care/${item}`, body),
};
