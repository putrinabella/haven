// Chore rotation and fairness. Pure, unit-tested.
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
 * Points per member, and who should take the next turn to even things out (null when balanced).
 * Every member appears, with 0 when they did nothing in the range.
 */
export function choreBalance(memberIds: string[], done: { doneBy: string; points: number }[]) {
  const points = new Map(memberIds.map((m) => [m, 0]));
  for (const d of done) if (points.has(d.doneBy)) points.set(d.doneBy, points.get(d.doneBy)! + d.points);
  const rows = [...points].map(([userId, p]) => ({ userId, points: p }));
  const total = rows.reduce((s, r) => s + r.points, 0);
  const min = Math.min(...rows.map((r) => r.points));
  const max = Math.max(...rows.map((r) => r.points));
  const lowest = rows.find((r) => r.points === min);
  return {
    total,
    members: rows.map((r) => ({ ...r, share: total ? Math.round((r.points / total) * 100) : 0 })),
    isBalanced: rows.length < 2 || min === max,
    suggestedNext: rows.length < 2 || min === max ? null : lowest!.userId,
  };
}
