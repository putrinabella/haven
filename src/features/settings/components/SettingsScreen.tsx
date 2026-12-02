"use client";
import { SignOutIcon } from "@phosphor-icons/react";
import { HouseholdSwitcher } from "@/features/household/components/HouseholdSwitcher";
import { MembersCard } from "@/features/household/components/MembersCard";
import { useLogout } from "@/shared/hooks/use-logout";
import { InstallCard } from "@/shared/pwa/InstallCard";
import { NotificationsCard } from "@/shared/pwa/NotificationsCard";
import { AppearanceCard } from "./AppearanceCard";
import { ProfileCard } from "./ProfileCard";
import { ReminderPrefsCard } from "./ReminderPrefsCard";

export function SettingsScreen() {
  const { logout } = useLogout();
  return (
    <div className="fade-in mx-auto max-w-2xl space-y-3">
      <h3 className="mt-2 text-[15px] font-extrabold">Profil</h3>
      <ProfileCard />

      <h3 className="pt-3 text-[15px] font-extrabold">Tampilan</h3>
      <AppearanceCard />

      <h3 className="pt-3 text-[15px] font-extrabold">Aplikasi</h3>
      <InstallCard />
      <NotificationsCard />

      <h3 className="pt-3 text-[15px] font-extrabold">Jenis pengingat</h3>
      <p className="-mt-1 text-xs text-slate">
        Pilih yang muncul di Home dan di ringkasan pagi. Berlaku untuk akunmu di
        semua perangkat.
      </p>
      <ReminderPrefsCard />

      <h3 className="pt-3 text-[15px] font-extrabold">Anggota</h3>
      <MembersCard />

      <h3 className="pt-3 text-[15px] font-extrabold">Rumah tangga</h3>
      <HouseholdSwitcher />

      <h3 className="pt-3 text-[15px] font-extrabold">Akun</h3>
      <button
        type="button"
        onClick={logout}
        className="hv-card tap flex w-full items-center justify-center gap-2 p-3.5 text-sm font-bold text-terra"
      >
        <SignOutIcon className="h-4 w-4" />
        Keluar
      </button>
    </div>
  );
}
