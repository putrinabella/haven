"use client";
import { useToast } from "@/shared/layout/Toast";
import { restoreService } from "@/shared/service/restore.service";
import { isUndoable } from "@/shared/utils/undo";
import { useBaseAction } from "./use-base-action";

/** A delete for <FormSheet onDelete>; `undoable` deletes skip its "are you sure?" step. */
export type DeleteFn = (() => Promise<unknown>) & { undoable?: boolean };

/**
 * Deletes one row of a resource. Resources the server can restore (see utils/undo.ts) delete at once
 * and the toast offers "Undo" for a few seconds; the others ask first (FormSheet does that).
 *
 *   const remove = useBillsDelete();
 *   <FormSheet onDelete={ed.item ? remove(ed.item.id) : undefined} ... />
 */
export function useBaseDelete({
  service,
  refresh = [],
}: {
  service: { basePath: string; delete: (id: string) => Promise<unknown> };
  refresh?: readonly string[];
}) {
  const toast = useToast();
  const undoable = isUndoable(service.basePath);
  const del = useBaseAction({
    mutationFn: (id: string) => service.delete(id),
    refresh,
    message: undoable ? null : "Deleted",
  });
  const restore = useBaseAction({
    mutationFn: (id: string) => restoreService.restore(service.basePath, id),
    refresh,
    message: "Restored",
  });

  return (id: string): DeleteFn =>
    Object.assign(
      async () => {
        await del(id);
        if (undoable)
          toast("Deleted", {
            label: "Undo",
            onClick: () => void restore(id),
          });
      },
      { undoable },
    );
}
