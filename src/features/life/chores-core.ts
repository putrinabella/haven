// Chore turns, schedule and the weekly summary. Pure, unit-tested.
import { addDays, diffDays } from "../../server/date-core.ts";

/** After `doneBy` finishes a chore it is the next member's turn (members in a stable order, e.g. by join date). */
export function nextTurn(memberIds: string[], doneBy: string): string | null {
  if (!memberIds.length) return null;
  const i = memberIds.indexOf(doneBy);
  if (i < 0) return memberIds[0]!;
  return memberIds[(i + 1) % memberIds.length]!;
}

export function choreSchedule(everyDays: number, lastDoneOn: string | null, today: string) {
  if (!lastDoneOn) return { isDue: true, nextDueOn: today, daysUntilDue: 0 };
  const nextDueOn = addDays(lastDoneOn, everyDays);
  const daysUntilDue = diffDays(today, nextDueOn);
  return { isDue: daysUntilDue <= 0, nextDueOn, daysUntilDue };
}

/**
 * What got done in a stretch of days: how many chores in all, and which ones each member did (each
 * name once, most done first). No points and no comparison: it is there to see, not to score.
 * Every member appears, with an empty list when they did none.
 */
export function choreWeek(memberIds: string[], done: { doneBy: string; choreName: string }[]) {
  const by = new Map(memberIds.map((m) => [m, new Map<string, number>()]));
  let total = 0;
  for (const d of done) {
    const names = by.get(d.doneBy);
    if (!names) continue;
    total++;
    names.set(d.choreName, (names.get(d.choreName) ?? 0) + 1);
  }
  return {
    total,
    members: [...by].map(([userId, names]) => ({
      userId,
      chores: [...names].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([n]) => n),
    })),
  };
}
