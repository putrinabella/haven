import { AppError } from "@/server/errors";
import { notifySelf, pushConfigured } from "@/server/push";
import { defineRoute } from "@/server/route";

/** Sends a test notification to all of the caller's devices. Returns { devices, sent }. */
export const POST = defineRoute(
  { name: "push.test", rateLimit: { limit: 5, windowSeconds: 60 } },
  async ({ user }) => {
    if (!pushConfigured())
      throw new AppError(
        503,
        "push_not_configured",
        "Push notifications are not set up on this server",
      );
    return notifySelf(user.id, {
      title: "Haven",
      body: "Notifications are on. We'll remind you about bills, events and more.",
      url: "/",
      tag: "test",
    });
  },
);
