"use client";
import { t } from "@/shared/i18n";
import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react";
import { useReminders } from "@/shared/hooks/use-session";
import { formatDay, relativeDays } from "@/shared/utils/format";
import { reminderMeta, reminderTitle } from "./reminder-meta";
import { Sheet } from "./Sheet";
import ActionButton from "@/shared/components/ActionButton";

export function RemindersSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data, isLoading, isError } = useReminders();
  return (
    <Sheet open={open} onClose={onClose} title="Reminders">
      {isLoading && (
        <p className="py-8 text-center text-sm text-slate">
          {t("Loading reminders…")}
        </p>
      )}
      {isError && (
        <p className="py-8 text-center text-sm text-terra">
          {t("Couldn't load reminders. Try again shortly.")}
        </p>
      )}
      {data && !data.length && (
        <p className="py-8 text-center text-sm text-slate">
          {t("No reminders. All good.")}
        </p>
      )}
      <div className="space-y-2.5">
        {data?.map((r, i) => {
          const { href, Icon } = reminderMeta(r.kind);
          const urgent = r.severity === "high";
          return (
            <Link
              key={`${r.kind}-${r.entityId ?? i}-${r.date}`}
              href={href}
              onClick={onClose}
              className="tap hv-card flex w-full items-center gap-3 p-3.5 text-left"
            >
              <span
                className={`grid h-10 w-10 flex-none place-items-center rounded-2xl ${urgent ? "bg-blush text-terra" : "bg-sage/50 text-forest"}`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">{reminderTitle(r)}</b>
                <span className="text-xs text-slate">
                  {r.date
                    ? `${relativeDays(r.daysUntil)} · ${formatDay(r.date)}`
                    : relativeDays(r.daysUntil)}
                </span>
              </span>
              <CaretRightIcon className="h-4 w-4 text-slate" />
            </Link>
          );
        })}
      </div>
      <ActionButton
        to="/settings?section=reminders"
        onClick={onClose}
        variant="soft"
        size="lg"
        block
        className="mt-3"
      >
        {t("Reminder settings")}
      </ActionButton>
    </Sheet>
  );
}
