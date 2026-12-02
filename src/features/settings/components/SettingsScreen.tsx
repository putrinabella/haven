"use client";
import { t } from "@/shared/i18n";
import { SignOutIcon } from "@phosphor-icons/react";
import { HouseholdSwitcher } from "@/features/household/components/HouseholdSwitcher";
import { MembersCard } from "@/features/household/components/MembersCard";
import { useLogout } from "@/shared/hooks/use-logout";
import { InstallCard } from "@/shared/pwa/InstallCard";
import { NotificationsCard } from "@/shared/pwa/NotificationsCard";
import { AppearanceCard } from "./AppearanceCard";
import { ExportCard } from "./ExportCard";
import { ProfileCard } from "./ProfileCard";
import { ReminderPrefsCard } from "./ReminderPrefsCard";

export function SettingsScreen() {
  const { logout } = useLogout();
  return (
    <div className="fade-in mx-auto max-w-2xl space-y-3">
      <h3 className="mt-2 text-[15px] font-extrabold">{t("Profile")}</h3>
      <ProfileCard />

      <h3 className="pt-3 text-[15px] font-extrabold">{t("Appearance")}</h3>
      <AppearanceCard />

      <h3 className="pt-3 text-[15px] font-extrabold">{t("App")}</h3>
      <InstallCard />
      <NotificationsCard />

      <h3 className="pt-3 text-[15px] font-extrabold">{t("Reminder types")}</h3>
      <p className="-mt-1 text-xs text-slate">
        {t(
          "Choose what shows on Home and in the morning digest. Applies to your account on every device.",
        )}
      </p>
      <ReminderPrefsCard />

      <h3 className="pt-3 text-[15px] font-extrabold">
        {t("Export and backup")}
      </h3>
      <ExportCard />

      <h3 className="pt-3 text-[15px] font-extrabold">{t("Members")}</h3>
      <MembersCard />

      <h3 className="pt-3 text-[15px] font-extrabold">{t("Household")}</h3>
      <HouseholdSwitcher />

      <h3 className="pt-3 text-[15px] font-extrabold">{t("Account")}</h3>
      <button
        type="button"
        onClick={logout}
        className="hv-card tap flex w-full items-center justify-center gap-2 p-3.5 text-sm font-bold text-terra"
      >
        <SignOutIcon className="h-4 w-4" />
        {t("Sign out")}
      </button>
    </div>
  );
}
