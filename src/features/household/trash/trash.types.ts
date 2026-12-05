import type { UndoablePath } from "@/shared/utils/undo";

/** One deleted thing waiting in the trash (GET /api/v1/trash). */
export interface TrashItem {
  /** The collection it was deleted from, e.g. "/life/tasks". */
  path: UndoablePath;
  id: string;
  /** Its name; null when it has none (then the kind is shown). */
  title: string | null;
  /** For money things: the amount as a decimal string. */
  amount: string | null;
  deletedAt: string;
  /** User id of who deleted it. */
  deletedBy: string | null;
}
