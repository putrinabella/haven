"use client";
import { t } from "@/shared/i18n";
import { SignOutIcon } from "@phosphor-icons/react";
import { HouseholdSwitcher } from "@/features/household/components/HouseholdSwitcher";
import { MembersCard } from "@/features/household/components/MembersCard";
import { TrashCard } from "@/features/household/components/TrashCard";
import { useLogout } from "@/shared/hooks/use-logout";
import { InstallCard } from "@/shared/pwa/InstallCard";
import { NotificationsCard } from "@/shared/pwa/NotificationsCard";
import { AppearanceCard } from "./AppearanceCard";
import { ExportCard } from "./ExportCard";
import { ProfileCard } from "./ProfileCard";
import { ReminderPrefsCard } from "./ReminderPrefsCard";

// Jump links for the long single column on phones (wide screens show everything at once).
const SECTIONS: [id: string, label: string][] = [
  ["set-profile", "Profile"],
  ["set-appearance", "Appearance"],
  ["set-app", "App"],
  ["set-reminders", "Reminders"],
  ["set-export", "Backup"],
  ["set-members", "Members"],
  ["set-household", "Household"],
  ["set-account", "Account"],
];

export function SettingsScreen() {
  const { logout } = useLogout();
  return (
    // Full content width like every other screen: two columns on wide screens, one on phones
    // (in the same order, so "Sign out" stays last).
    <div className="fade-in lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <nav
        aria-label={t("Settings sections")}
        className="hs -mx-5 flex gap-2 px-5 pb-1 md:-mx-8 md:px-8 lg:hidden"
      >
        {SECTIONS.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="tap flex-none rounded-full border border-line bg-surf px-3.5 py-2 text-xs font-bold text-forest"
          >
            {t(label)}
          </a>
        ))}
      </nav>
      <div className="space-y-3">
        <h3
          id="set-profile"
          className="scroll-mt-24 mt-2 text-[15px] font-extrabold"
        >
          {t("Profile")}
        </h3>
        <ProfileCard />

        <h3
          id="set-appearance"
          className="scroll-mt-24 pt-3 text-[15px] font-extrabold"
        >
          {t("Appearance")}
        </h3>
        <AppearanceCard />

        <h3
          id="set-app"
          className="scroll-mt-24 pt-3 text-[15px] font-extrabold"
        >
          {t("App")}
        </h3>
        <InstallCard />
        <NotificationsCard />
      </div>

      <div className="space-y-3">
        <h3
          id="set-reminders"
          className="scroll-mt-24 pt-3 text-[15px] font-extrabold lg:mt-2 lg:pt-0"
        >
          {t("Reminder types")}
        </h3>
        <p className="-mt-1 text-xs text-slate">
          {t(
            "Choose what shows on Home and in the morning digest. Applies to your account on every device.",
          )}
        </p>
        <ReminderPrefsCard />

        <h3
          id="set-export"
          className="scroll-mt-24 pt-3 text-[15px] font-extrabold"
        >
          {t("Export and backup")}
        </h3>
        <ExportCard />

        <h3
          id="set-members"
          className="scroll-mt-24 pt-3 text-[15px] font-extrabold"
        >
          {t("Members")}
        </h3>
        <MembersCard />

        <h3
          id="set-household"
          className="scroll-mt-24 pt-3 text-[15px] font-extrabold"
        >
          {t("Household")}
        </h3>
        <HouseholdSwitcher />
        <TrashCard />

        <h3
          id="set-account"
          className="scroll-mt-24 pt-3 text-[15px] font-extrabold"
        >
          {t("Account")}
        </h3>
        <button
          type="button"
          onClick={logout}
          className="hv-card tap flex w-full items-center justify-center gap-2 p-3.5 text-sm font-bold text-terra"
        >
          <SignOutIcon className="h-4 w-4" />
          {t("Sign out")}
        </button>
      </div>
    </div>
  );
}
