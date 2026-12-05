"use client";
import { t } from "@/shared/i18n";
import Link from "next/link";
import { CheckIcon } from "@phosphor-icons/react";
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

export function TaskSnapshot({ tasks }: { tasks: HomeData["tasks"] }) {
  const complete = useDashboardCompleteTask();
  const toast = useToast();
  if (!tasks.length)
    return (
      <Link
        href="/life"
        className="tap hv-card mt-3 block p-4 text-center text-sm text-slate"
      >
        {t("No open tasks. Add one in Life")}
      </Link>
    );
  return (
    <div className="hv-card mt-3 p-2">
      {tasks.map((task) => (
        <div
          key={task.id}
          className="flex items-center gap-3 rounded-2xl p-2.5"
        >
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
    </div>
  );
}
