"use client";
import { HouseIcon, SignOutIcon } from "@phosphor-icons/react";
import { useHouseholds, useMe } from "@/shared/hooks/use-session";
import { useLogout } from "@/shared/hooks/use-logout";
import { InstallCard } from "@/shared/pwa/InstallCard";
import { NotificationsCard } from "@/shared/pwa/NotificationsCard";

export function SettingsScreen() {
  const { data: me } = useMe();
  const { data: households } = useHouseholds();
  const { logout } = useLogout();
  return (
    <div className="fade-in mx-auto max-w-2xl space-y-3">
      <h3 className="mt-2 text-[15px] font-extrabold">Aplikasi</h3>
      <InstallCard />
      <NotificationsCard />

      <h3 className="pt-3 text-[15px] font-extrabold">Rumah tangga</h3>
      <div className="hv-card divide-y divide-line">
        {households?.map((h) => (
          <div key={h.id} className="flex items-center gap-3 p-4">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-sage/50 text-forest">
              <HouseIcon className="h-5 w-5" />
            </span>
            <span className="flex-1">
              <b className="block text-sm">{h.name}</b>
              <span className="text-xs text-slate capitalize">{h.role}</span>
            </span>
          </div>
        ))}
      </div>

      <h3 className="pt-3 text-[15px] font-extrabold">Akun</h3>
      <div className="hv-card flex items-center gap-3 p-4">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-forest text-sm font-extrabold text-white">
          {(me?.name || me?.email || "?").charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <b className="block truncate text-sm">{me?.name || "Tanpa nama"}</b>
          <span className="block truncate text-xs text-slate">{me?.email}</span>
        </span>
        <button
          type="button"
          onClick={logout}
          className="tap flex items-center gap-1.5 rounded-full border border-line bg-surf px-3.5 py-2 text-sm font-bold text-terra"
        >
          <SignOutIcon className="h-4 w-4" />
          Keluar
        </button>
      </div>
    </div>
  );
}
