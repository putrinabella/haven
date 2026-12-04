import { resourceClient } from "./resourceClient";

/** REST client for /push: this device's Web Push subscription. */
export const pushService = {
  subscribe: (body: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    timeZone: string;
  }) => resourceClient.send("POST", "/push/subscriptions", body),
  unsubscribe: (endpoint: string) =>
    resourceClient.send("DELETE", "/push/subscriptions", { endpoint }),
  /** Sends a test notification to every device of this account. */
  test: () =>
    resourceClient.send<{ devices: number; sent: number }>(
      "POST",
      "/push/test",
    ),
};
