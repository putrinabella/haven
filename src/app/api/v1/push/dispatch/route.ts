import { timingSafeEqual } from "node:crypto";
import { UnauthorizedError } from "@/server/errors";
import { postAllRecurring } from "@/features/finance/server/recurring";
import { dispatchDailyDigests } from "@/server/push";
import { defineRoute } from "@/server/route";

const matches = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * The daily job: posts due recurring transactions, then sends the reminder digest to every subscribed device (once per device per local day).
 * Called by a scheduler with `Authorization: Bearer $CRON_SECRET` (Vercel Cron sends exactly that).
 * GET because that is what schedulers call; running it twice on the same day sends nothing new.
 */
export const GET = defineRoute(
  { name: "push.dispatch", auth: "public", rateLimit: false },
  async ({ request }) => {
    const secret = process.env.CRON_SECRET;
    const given = request.headers.get("authorization") ?? "";
    if (!secret || secret.length < 16 || !matches(given, `Bearer ${secret}`))
      throw new UnauthorizedError();
    const recurringPosted = await postAllRecurring();
    return { recurringPosted, ...(await dispatchDailyDigests()) };
  },
);
