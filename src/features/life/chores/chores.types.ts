export interface Chore {
  id: string;
  name: string;
  everyDays: number;
  /** False: "either of us", nobody's turn. */
  takeTurns: boolean;
  turnUserId: string | null;
  iconSlug: string | null;
  lastDoneOn: string | null;
  lastDoneBy: string | null;
  isDue: boolean;
  nextDueOn: string;
  daysUntilDue: number;
}

export interface ChoreDone {
  id: string;
  choreId: string;
  choreName: string;
  doneBy: string;
  doneByName: string | null;
  doneOn: string;
  /** When a partner said thank you for it, and who. */
  thankedAt: string | null;
  thankedBy: string | null;
}

/** What got done in a stretch of days: how many, and which chores each member did. */
export interface ChoreWeek {
  total: number;
  members: { userId: string; chores: string[] }[];
}
