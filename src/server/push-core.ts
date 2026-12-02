// Pure helpers for Web Push (no framework imports, unit tested).

export interface PushPayload {
  title: string;
  body: string;
  /** Page the notification opens, e.g. "/" or "/finance?tab=bills". */
  url: string;
  /** Same tag replaces the previous notification instead of stacking (one digest per day). */
  tag?: string;
}

export interface DigestReminder {
  title: string;
  severity: "high" | "normal";
  daysUntil: number | null;
}

/** "YYYY-MM-DD" for an instant in an IANA zone. Unknown zones fall back to UTC. */
export function localDay(at: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(at);
  } catch {
    return at.toISOString().slice(0, 10);
  }
}

/** The morning digest: urgent items first, at most three lines. Null when there is nothing to say. */
export function buildDigest(
  reminders: DigestReminder[],
  today: string,
): PushPayload | null {
  if (!reminders.length) return null;
  const urgent = reminders.filter((r) => r.severity === "high");
  const sorted = [...urgent, ...reminders.filter((r) => r.severity !== "high")];
  const lines = sorted.slice(0, 3).map((r) => `• ${r.title}`);
  const more = reminders.length - lines.length;
  if (more > 0) lines.push(`+${more} more`);
  const title = urgent.length
    ? urgent.length === 1
      ? "1 thing needs attention today"
      : `${urgent.length} things need attention today`
    : `${reminders.length} reminder${reminders.length === 1 ? "" : "s"} coming up`;
  return {
    title,
    body: lines.join("\n"),
    url: "/?reminders=1",
    tag: `digest-${today}`,
  };
}

/** The push service answers 404/410 when the device unsubscribed: the row should be deleted. */
export const isGone = (statusCode: number | undefined) =>
  statusCode === 404 || statusCode === 410;

/**
 * Activity kinds worth a push to the partner, and the page each one opens. Everything else stays in
 * the feed only (logging a meal at 2 am should not buzz anyone's phone).
 */
const PARTNER_KINDS: Record<string, string> = {
  "finance.bills.created": "/finance?tab=bills",
  "finance.bills.paid": "/finance?tab=bills",
  "finance.income.received": "/finance?tab=money",
  "life.chores.done": "/finance?tab=chores",
  "life.buyItems.created": "/life?tab=buy",
  "food.recipes.sentToBuyList": "/life?tab=buy",
  "food.mealPlan.sentToBuyList": "/life?tab=buy",
  "life.tasks.created": "/life?tab=todo",
  "life.events.created": "/life?tab=events",
};

/** The push a partner gets for an activity entry, or null when this kind does not notify. */
export function partnerPush(
  entry: { kind: string; title: string; visibleTo?: string | null },
  actorName: string | null,
): PushPayload | null {
  const url = PARTNER_KINDS[entry.kind];
  if (!url || entry.visibleTo) return null; // private entries never leave their owner
  return {
    title: actorName?.trim() || "Haven",
    body: entry.title,
    url,
    tag: `partner-${entry.kind}`,
  };
}
