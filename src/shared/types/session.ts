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
  kind: string;
  severity: "high" | "normal";
  date: string | null;
  daysUntil: number | null;
  title: string;
  entityType: string | null;
  entityId: string | null;
}
