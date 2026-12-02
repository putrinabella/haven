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
