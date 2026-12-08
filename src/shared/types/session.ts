/** Who is signed in, their households and their reminders (GET /me, /households, /reminders). */

export interface Me {
  id: string;
  name: string | null;
  email: string;
}
export interface Household {
  id: string;
  name: string;
  role: "owner" | "admin" | "member";
  /** The household the app is working on now. */
  isActive: boolean;
}
export interface Reminder {
  /** Stable id of this occurrence (`kind:entityId:date`); read and cleared state is kept by it. */
  key: string;
  /** false: new, counted on the bell badge. */
  read: boolean;
  kind: string;
  severity: "high" | "normal";
  date: string | null;
  daysUntil: number | null;
  title: string;
  entityType: string | null;
  entityId: string | null;
}

/** What a member did with a bell reminder: read (off the badge), cleared (hidden), restored (undo clear). */
export type ReminderState = "read" | "cleared" | "restored";
