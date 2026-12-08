"use client";
import { t, tc } from "@/shared/i18n";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellIcon,
  CaretLeftIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react";
import { useFirstName, useReminders } from "@/shared/hooks/use-session";
import { OfflineBanner } from "./OfflineBanner";
import { HouseholdGate } from "./HouseholdGate";
import {
  MAIN_TABS,
  MODULES,
  activeTab,
  isModule,
  titleOf,
  type NavItem,
} from "./nav";
import { RemindersSheet } from "./RemindersSheet";
import { SearchSheet } from "./SearchSheet";
import { LookSync } from "@/shared/theme/LookSync";

/**
 * Mobile first: phones get a sticky header and the five-tab bottom nav (like the prototype).
 * Tablet (md) gets an icon rail on the left, desktop (lg) a full sidebar listing every module.
 */
export function AppShell({
  children,
  onboarding,
}: {
  children: ReactNode;
  onboarding: ReactNode;
}) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState<"search" | "reminders" | null>(null);

  return (
    <div className="min-h-dvh md:flex">
      <SideNav pathname={pathname} />
      <div className="min-w-0 flex-1">
        <Header
          pathname={pathname}
          onSearch={() => setSheet("search")}
          onReminders={() => setSheet("reminders")}
        />
        <main
          className="mx-auto w-full max-w-[1120px] px-5 pt-3 md:px-8 md:pt-4"
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 120px)",
          }}
        >
          <OfflineBanner />
          <HouseholdGate onboarding={onboarding}>{children}</HouseholdGate>
        </main>
      </div>
      <LookSync />
      <BottomNav pathname={pathname} />
      <SearchSheet open={sheet === "search"} onClose={() => setSheet(null)} />
      <RemindersSheet
        open={sheet === "reminders"}
        onClose={() => setSheet(null)}
      />
    </div>
  );
}

/** The Haven mark (same drawing as public/icons/icon.svg): a simple house. */
function HavenMark({ className }: { className?: string }) {
  return (
    <svg viewBox="40 46 176 164" className={className} aria-hidden>
      <path d="M111 196v-32a17 17 0 0 1 34 0v32z" fill="#F4E3B2" />
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="18"
      >
        <path d="M54 122l74-62 74 62" />
        <path d="M78 108v78a10 10 0 0 0 10 10h80a10 10 0 0 0 10-10v-78" />
      </g>
    </svg>
  );
}

function Logo({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <span
      className={`grid flex-none place-items-center rounded-2xl bg-forest text-white ${className}`}
      style={{ boxShadow: "0 5px 0 -1px var(--color-forest-deep)" }}
    >
      <HavenMark className="h-7 w-7" />
    </span>
  );
}

function Header({
  pathname,
  onSearch,
  onReminders,
}: {
  pathname: string;
  onSearch: () => void;
  onReminders: () => void;
}) {
  const name = useFirstName();
  const { data: reminders } = useReminders();
  const count = reminders?.length ?? 0;
  // Pages inside a module (a note) have their own back link, so the header adds no second one.
  const nested = pathname.split("/").filter(Boolean).length > 1;
  const mod = isModule(pathname) && !nested;
  const initial = name.charAt(0).toUpperCase();

  return (
    <header
      id="hv-hdr"
      className="sticky top-0 z-30 bg-ivory/95 px-5 pb-3 backdrop-blur md:px-8"
      style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 14px)" }}
    >
      <div className="mx-auto flex w-full max-w-[1056px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {mod ? (
            <Link
              href="/more"
              className="tap grid h-11 w-11 flex-none place-items-center rounded-2xl border border-line bg-surf md:hidden"
              aria-label={t("Back to More")}
            >
              <CaretLeftIcon className="h-5 w-5" />
            </Link>
          ) : (
            <span className="md:hidden">
              <Logo />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate">
              {mod ? (
                <span className="md:hidden">{t("Back to More")}</span>
              ) : null}
              <span className={mod ? "hidden md:inline" : ""}>
                {t("Hi, {name}", { name })}
              </span>
            </p>
            <h1 className="truncate text-xl leading-tight font-black text-forest md:text-2xl">
              {titleOf(pathname)}
            </h1>
          </div>
        </div>
        <div className="flex flex-none items-center gap-1.5">
          <button
            type="button"
            onClick={onSearch}
            className="tap grid h-10 w-10 place-items-center rounded-full border border-line bg-surf"
            aria-label={t("Search")}
          >
            <MagnifyingGlassIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onReminders}
            className="tap relative grid h-10 w-10 place-items-center rounded-full border border-line bg-surf"
            aria-label={t("Reminders ({count})", { count })}
          >
            <BellIcon className="h-5 w-5" />
            {count > 0 && (
              <i className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-terra px-1 text-xs font-extrabold text-white not-italic">
                {count > 99 ? "99+" : count}
              </i>
            )}
          </button>
          <Link
            href="/settings"
            className="tap grid h-10 w-10 place-items-center rounded-full border-2 border-ivory bg-forest text-sm font-extrabold text-white"
            aria-label={t("Profile and settings")}
          >
            {initial || "·"}
          </Link>
        </div>
      </div>
    </header>
  );
}

function BottomNav({ pathname }: { pathname: string }) {
  const active = activeTab(pathname);
  return (
    <nav
      id="hv-nav"
      aria-label={t("Main navigation")}
      className="fixed inset-x-0 bottom-0 z-40 flex justify-around rounded-t-[26px] border-t border-line bg-surf px-2 pt-2 md:hidden"
      style={{
        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 6px)",
        boxShadow: "0 -10px 24px -14px var(--hv-shadow)",
      }}
    >
      {MAIN_TABS.map(({ href, label, Icon }) => {
        const on = active === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={`tap flex flex-1 flex-col items-center gap-0.5 py-1.5 ${on ? "text-forest" : "text-slate"}`}
          >
            <span
              className={`rounded-full px-5 py-1 ${on ? "bg-sage/60" : ""}`}
            >
              <Icon className="h-5 w-5" weight={on ? "fill" : "regular"} />
            </span>
            <span className="text-xs font-bold">{tc("nav", label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SideNav({ pathname }: { pathname: string }) {
  const active = activeTab(pathname);
  const section = "/" + (pathname.split("/")[1] ?? "");
  const item = ({ href, label, Icon }: NavItem, on: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={on ? "page" : undefined}
      className={`tap flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-xs font-bold lg:flex-row lg:gap-3 lg:px-3 lg:py-2.5 lg:text-sm ${
        on ? "bg-sage/60 text-forest" : "text-slate hover:bg-sage/25"
      }`}
    >
      <Icon className="h-5 w-5 flex-none" weight={on ? "fill" : "regular"} />
      <span className="truncate">{tc("nav", label)}</span>
    </Link>
  );
  return (
    <aside
      id="hv-side"
      className="sticky top-0 hidden h-dvh w-[92px] flex-none flex-col gap-1 overflow-y-auto border-r border-line bg-surf/70 px-2.5 py-5 backdrop-blur md:flex lg:w-64 lg:px-4"
    >
      <div className="mb-4 flex items-center justify-center gap-3 lg:justify-start lg:px-1">
        <Logo />
        <span className="hidden text-xl font-black text-forest lg:inline">
          Haven
        </span>
      </div>
      {/* On md the rail shows the five tabs (modules live under More); on lg every module is listed. */}
      {MAIN_TABS.map((tab) => (
        <span
          key={tab.href}
          className={tab.href === "/more" ? "lg:hidden" : ""}
        >
          {item(tab, active === tab.href)}
        </span>
      ))}
      <p className="mt-4 mb-1 hidden px-3 text-xs font-extrabold tracking-wider text-slate uppercase lg:block">
        {t("Modules")}
      </p>
      <div className="hidden flex-col gap-1 lg:flex">
        {MODULES.map((m) => item(m, section === m.href))}
      </div>
    </aside>
  );
}
