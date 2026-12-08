"use client";
import { t } from "@/shared/i18n";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import {
  BellIcon,
  CaretLeftIcon,
  CaretRightIcon,
  DownloadSimpleIcon,
  ListChecksIcon,
  PaintBrushIcon,
  SignOutIcon,
  TrashIcon,
  UsersThreeIcon,
  type Icon,
} from "@phosphor-icons/react";
import { HouseholdSwitcher } from "@/features/household/components/HouseholdSwitcher";
import { MembersCard } from "@/features/household/components/MembersCard";
import { TrashSection } from "@/features/household/components/TrashSection";
import { useLogout } from "@/shared/hooks/use-logout";
import { InstallCard } from "@/shared/pwa/InstallCard";
import { NotificationsCard } from "@/shared/pwa/NotificationsCard";
import { AppearanceCard } from "./AppearanceCard";
import { ExportCard } from "./ExportCard";
import { ProfileCard } from "./ProfileCard";
import { ReminderPrefsCard } from "./ReminderPrefsCard";

/*
 * Settings is a short menu; each row opens its own page (`?section=`), so nothing is more than
 * one tap and one screen away. Phones show the menu or one page; wide screens show both side by side.
 */

const SECTIONS = [
  "appearance",
  "notifications",
  "reminders",
  "household",
  "trash",
  "backup",
] as const;
type SectionKey = (typeof SECTIONS)[number];

const META: Record<
  SectionKey,
  { title: string; sub: string; Icon: Icon; bg: string; fg: string }
> = {
  appearance: {
    title: "Appearance",
    sub: "Language, light or dark, colours",
    Icon: PaintBrushIcon,
    bg: "var(--color-blush)",
    fg: "var(--color-terra)",
  },
  notifications: {
    title: "App and notifications",
    sub: "Install on this phone, push alerts",
    Icon: BellIcon,
    bg: "var(--color-butter)",
    fg: "var(--color-gold-ink)",
  },
  reminders: {
    title: "Reminder types",
    sub: "What shows on Home and in the digest",
    Icon: ListChecksIcon,
    bg: "var(--color-mint)",
    fg: "var(--color-forest)",
  },
  household: {
    title: "Household and members",
    sub: "Invite someone, switch household",
    Icon: UsersThreeIcon,
    bg: "var(--color-mist)",
    fg: "var(--color-slate)",
  },
  trash: {
    title: "Trash",
    sub: "Bring deleted things back or erase them",
    Icon: TrashIcon,
    bg: "var(--color-blush)",
    fg: "var(--color-terra)",
  },
  backup: {
    title: "Export and backup",
    sub: "Download your data",
    Icon: DownloadSimpleIcon,
    bg: "var(--color-mint)",
    fg: "var(--color-forest)",
  },
};

/** The open settings page, in `?section=` so the phone's back button returns to the menu. */
function useSection() {
  return useQueryState(
    "section",
    parseAsStringLiteral(SECTIONS).withOptions({
      history: "push",
      scroll: true,
    }),
  );
}

export function SettingsScreen() {
  const [section, setSection] = useSection();
  // Wide screens always show a page next to the menu: the first one until another is picked.
  const shown = section ?? "appearance";
  return (
    <div className="fade-in lg:grid lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <div className={section ? "hidden lg:block" : ""}>
        <Menu active={shown} onOpen={(key) => void setSection(key)} />
      </div>
      <div className={section ? "" : "hidden lg:block"}>
        <button
          type="button"
          onClick={() => void setSection(null)}
          className="tap -ml-1 inline-flex items-center gap-1 py-1 text-sm font-bold text-forest lg:hidden"
        >
          <CaretLeftIcon className="h-4 w-4" weight="bold" />
          {t("Settings")}
        </button>
        <h2 className="mt-1 mb-3 text-lg font-extrabold lg:mt-0">
          {t(META[shown].title)}
        </h2>
        <SectionBody section={shown} />
      </div>
    </div>
  );
}

function Menu({
  active,
  onOpen,
}: {
  active: SectionKey;
  onOpen: (key: SectionKey) => void;
}) {
  const { logout } = useLogout();
  return (
    <div className="space-y-3">
      <ProfileCard />
      <nav
        aria-label={t("Settings sections")}
        className="hv-card divide-y divide-line overflow-hidden"
      >
        {SECTIONS.map((key) => {
          const { title, sub, Icon: I, bg, fg } = META[key];
          const on = key === active;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onOpen(key)}
              aria-current={on ? "page" : undefined}
              className={`tap flex w-full items-center gap-3 px-4 py-3.5 text-left ${on ? "lg:bg-mint/40" : ""}`}
            >
              <span
                className="grid h-10 w-10 flex-none place-items-center rounded-2xl"
                style={{ background: bg, color: fg }}
              >
                <I className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-sm">{t(title)}</b>
                <span className="block truncate text-xs text-slate">
                  {t(sub)}
                </span>
              </span>
              <CaretRightIcon className="h-4 w-4 flex-none text-slate" />
            </button>
          );
        })}
      </nav>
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

function SectionBody({ section }: { section: SectionKey }) {
  switch (section) {
    case "appearance":
      return <AppearanceCard />;
    case "notifications":
      return (
        <div className="space-y-3">
          <NotificationsCard />
          <InstallCard />
        </div>
      );
    case "reminders":
      return (
        <div className="space-y-3">
          <p className="text-xs text-slate">
            {t(
              "Choose what shows on Home and in the morning digest. Applies to your account on every device.",
            )}
          </p>
          <ReminderPrefsCard />
        </div>
      );
    case "household":
      return (
        <div className="space-y-3">
          <MembersCard />
          <HouseholdSwitcher />
        </div>
      );
    case "trash":
      return <TrashSection />;
    case "backup":
      return <ExportCard />;
  }
}
