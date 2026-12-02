"use client";
import { BellRingingIcon } from "@phosphor-icons/react";
import { useToast } from "@/shared/layout/Toast";
import { ApiError } from "@/shared/service/apiFetch";
import { usePush } from "./use-push";

const COPY: Record<string, string> = {
  unsupported: "Browser ini belum mendukung notifikasi push.",
  "not-configured":
    "Notifikasi belum disiapkan di server (kunci VAPID belum diisi).",
  "needs-install":
    "Di iPhone/iPad, pasang Haven ke layar utama dulu, lalu buka dari ikonnya.",
  denied:
    "Notifikasi diblokir. Izinkan dari pengaturan browser, lalu muat ulang.",
  off: "Ringkasan pengingat tiap pagi: tagihan, agenda, siklus, pantry dan lainnya.",
  on: "Aktif di perangkat ini. Ringkasan pengingat dikirim tiap pagi.",
};

/** Push notifications on/off for THIS device, plus a test button. */
export function NotificationsCard() {
  const { state, busy, enable, disable, test } = usePush();
  const toast = useToast();
  const on = state === "on";
  const usable = state === "on" || state === "off";

  async function toggle() {
    try {
      if (on) {
        await disable();
        toast("Notifikasi dimatikan di perangkat ini");
      } else if (await enable()) toast("Notifikasi aktif");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Gagal mengubah notifikasi");
    }
  }

  async function sendTest() {
    try {
      const { sent } = await test();
      toast(
        sent ? "Notifikasi uji dikirim" : "Belum ada perangkat yang terdaftar",
      );
    } catch (e) {
      toast(
        e instanceof ApiError ? e.message : "Gagal mengirim notifikasi uji",
      );
    }
  }

  return (
    <div id="notifications" className="hv-card p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-sage/50 text-forest">
          <BellRingingIcon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <b className="block text-sm">Notifikasi push</b>
          <span className="text-xs text-slate">{COPY[state]}</span>
        </div>
        {usable && (
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Notifikasi push"
            disabled={busy}
            onClick={toggle}
            className={`relative h-7 w-12 flex-none rounded-full transition-colors disabled:opacity-60 ${on ? "bg-forest" : "bg-line"}`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`}
            />
          </button>
        )}
      </div>
      {on && (
        <button
          type="button"
          onClick={sendTest}
          className="tap mt-3 w-full rounded-full bg-sage/60 py-2.5 text-sm font-bold text-forest"
        >
          Kirim notifikasi uji
        </button>
      )}
    </div>
  );
}
