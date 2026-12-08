"use client";
import { t } from "@/shared/i18n";
import {
  CircleNotchIcon,
  DatabaseIcon,
  FileCsvIcon,
} from "@phosphor-icons/react";
import { useState, type ComponentType } from "react";
import { useToday } from "@/shared/hooks/use-today";
import { useToast } from "@/shared/layout/Toast";
import { exportService } from "../export/export.service";

/** Transactions as CSV and a full JSON backup of what this member can see. */
export function ExportCard() {
  const { tz } = useToday();
  const show = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, path: string, done: string) => {
    if (busy) return;
    setBusy(key);
    try {
      await exportService.download(path);
      show(done);
    } finally {
      setBusy(null);
    }
  };

  const rows: [
    string,
    string,
    string,
    string,
    ComponentType<{ className?: string }>,
  ][] = [
    [
      "csv",
      "Transactions (CSV)",
      "Every transaction, opens in Excel or Google Sheets",
      `/export/transactions?tz=${encodeURIComponent(tz)}`,
      FileCsvIcon,
    ],
    [
      "backup",
      "Back up all data (JSON)",
      "Money, food, notes, beauty, assets. Your partner's private items are left out.",
      "/export/backup",
      DatabaseIcon,
    ],
  ];

  return (
    <div className="hv-card divide-y divide-line">
      {rows.map(([key, label, hint, path, Icon]) => (
        <button
          key={key}
          type="button"
          disabled={busy !== null}
          onClick={() => run(key, path, "Download ready")}
          className="tap flex w-full items-center gap-3 px-4 py-3 text-left disabled:opacity-60"
        >
          <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-sage/50 text-forest">
            {busy === key ? (
              <CircleNotchIcon className="h-4 w-4 animate-spin" />
            ) : (
              <Icon className="h-4 w-4" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">{t(label)}</span>
            <span className="block text-xs text-slate">{t(hint)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
