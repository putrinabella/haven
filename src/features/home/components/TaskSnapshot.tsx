"use client";
import { t } from "@/shared/i18n";
import Link from "next/link";
import { CheckIcon, PlusIcon } from "@phosphor-icons/react";
import { useToast } from "@/shared/layout/Toast";
import { formatDay } from "@/shared/utils/format";
import { useDashboardCompleteTask } from "../dashboard/hooks/useDashboardCompleteTask";
import type { HomeData } from "../dashboard/dashboard.types";

const PRIORITY: Record<string, string> = {
  high: "bg-blush text-terra",
  medium: "bg-butter text-gold-ink",
  low: "bg-mist text-slate",
};
const PRIORITY_LABEL: Record<string, string> = {
  high: "Important",
  medium: "Medium",
  low: "Relaxed",
};

/** Open tasks as rows of the Today panel, each with a tick-off circle. */
export function TaskRows({ tasks }: { tasks: HomeData["tasks"] }) {
  const complete = useDashboardCompleteTask();
  const toast = useToast();
  if (!tasks.length)
    return (
      <Link
        href="/life"
        className="tap flex items-center gap-3 px-4 py-3 text-sm text-slate"
      >
        <span className="grid h-6 w-6 flex-none place-items-center rounded-full border border-dashed border-line">
          <PlusIcon className="h-3.5 w-3.5" />
        </span>
        {t("No open tasks. Add one in Life")}
      </Link>
    );
  return (
    <>
      {tasks.map((task) => (
        <div key={task.id} className="flex items-center gap-3 px-4 py-3">
          <button
            type="button"
            className="ck tap"
            aria-label={t("Mark done: {title}", { title: task.title })}
            onClick={() =>
              complete.mutate(task.id, {
                onSuccess: () => toast("Task done"),
                onError: () => toast("Couldn't save. Try again"),
              })
            }
          >
            <CheckIcon className="h-3.5 w-3.5 opacity-0" weight="bold" />
          </button>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">
              {task.title}
            </span>
            {task.dueOn && (
              <span className="text-xs text-slate">
                {t("Due {date}", { date: formatDay(task.dueOn) })}
              </span>
            )}
          </span>
          <span
            className={`rounded-full px-2 py-1 text-xs font-bold ${PRIORITY[task.priority]}`}
          >
            {t(PRIORITY_LABEL[task.priority])}
          </span>
        </div>
      ))}
    </>
  );
}
