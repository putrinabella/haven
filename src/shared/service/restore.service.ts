import { resourceClient } from "./resourceClient";

/** Brings back a row deleted moments ago (the "Undo" in the toast). */
export const restoreService = {
  restore: (path: string, id: string) =>
    resourceClient.send<void>("POST", "/restore", { path, id }),
};
