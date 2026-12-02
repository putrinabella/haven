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
import { ApiError } from "@/shared/service/apiFetch";

/** Fetches a file from the API and saves it, so a failure shows a toast instead of a broken download. */
async function download(path: string) {
  const res = await fetch(`/api/v1${path}`, { cache: "no-store" });
  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as {
      meta?: { message?: string };
    } | null;
    throw new ApiError(
      json?.meta?.message || `Download failed (${res.status})`,
      res.status,
    );
  }
  const name =
    /filename="([^"]+)"/.exec(
      res.headers.get("content-disposition") ?? "",
    )?.[1] ?? "haven-export";
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Transactions as CSV and a full JSON backup of what this member can see. */
export function ExportCard() {
  const { tz } = useToday();
  const show = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, path: string, done: string) => {
    if (busy) return;
    setBusy(key);
    try {
      await download(path);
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
