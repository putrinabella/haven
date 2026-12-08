import { resourceClient } from "@/shared/service/resourceClient";

/** REST client for /cycle/heads-up: tells the partner the period is coming. */
export const headsUpService = {
  send: (today: string) =>
    resourceClient.send("POST", "/cycle/heads-up", { today }),
};
