export type Priority = "high" | "medium" | "low";

export interface Task {
  id: string;
  title: string;
  note: string | null;
  assignedTo: string | null;
  priority: Priority;
  dueOn: string | null;
  completedAt: string | null;
  completedBy: string | null;
}
