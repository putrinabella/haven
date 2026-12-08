export interface Chore {
  id: string;
  name: string;
  points: number;
  everyDays: number;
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
  points: number;
}

export interface ChoreBalance {
  total: number;
  members: { userId: string; points: number; share: number }[];
  isBalanced: boolean;
  suggestedNext: string | null;
}
