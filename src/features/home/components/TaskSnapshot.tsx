"use client";
import Link from "next/link";
import { CheckIcon } from "@phosphor-icons/react";
import { useToast } from "@/shared/layout/Toast";
import { formatDay } from "@/shared/utils/format";
import { useCompleteTask, type HomeData } from "../api";

const PRIORITY: Record<string, string> = {
  high: "bg-blush text-terra",
  medium: "bg-butter text-gold-ink",
  low: "bg-mist text-slate",
};
const PRIORITY_LABEL: Record<string, string> = {
  high: "Penting",
  medium: "Sedang",
  low: "Santai",
};

export function TaskSnapshot({ tasks }: { tasks: HomeData["tasks"] }) {
  const complete = useCompleteTask();
  const toast = useToast();
  if (!tasks.length)
    return (
      <Link
        href="/life"
        className="tap hv-card block p-4 text-center text-sm text-slate"
      >
        Tidak ada tugas terbuka. Tambah tugas di Life
      </Link>
    );
  return (
    <div className="hv-card p-2">
      {tasks.map((t) => (
        <div key={t.id} className="flex items-center gap-3 rounded-2xl p-2.5">
          <button
            type="button"
            className="ck tap"
            aria-label={`Tandai selesai: ${t.title}`}
            onClick={() =>
              complete.mutate(t.id, {
                onSuccess: () => toast("Tugas selesai"),
                onError: () => toast("Gagal menyimpan. Coba lagi"),
              })
            }
          >
            <CheckIcon className="h-3.5 w-3.5 opacity-0" weight="bold" />
          </button>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">
              {t.title}
            </span>
            {t.dueOn && (
              <span className="text-[11px] text-slate">
                Tenggat {formatDay(t.dueOn)}
              </span>
            )}
          </span>
          <span
            className={`rounded-full px-2 py-1 text-[11px] font-bold ${PRIORITY[t.priority]}`}
          >
            {PRIORITY_LABEL[t.priority]}
          </span>
        </div>
      ))}
    </div>
  );
}
