import { z } from "zod";
import { markReminders } from "@/features/dashboard/server/reminder-reads";
import { defineRoute } from "@/server/route";

const body = z.object({
  keys: z.array(z.string().min(1).max(200)).min(1).max(200),
  state: z.enum(["read", "cleared", "restored"]),
});

/** Marks bell reminders for the caller: read (off the badge), cleared (hidden) or restored (undo clear). */
export const POST = defineRoute({ name: "reminders.state", auth: "household", body }, ({ household, body }) =>
  markReminders(household, body.keys, body.state),
);
