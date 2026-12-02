"use client";
import { t } from "@/shared/i18n";
import type { ReactNode } from "react";
import { useHouseholds } from "@/shared/hooks/use-session";

/**
 * Every feature needs a household. Without one, `onboarding` is shown instead of the page (the app
 * passes the create-or-join screen from features/household; shared/ stays feature-agnostic).
 */
export function HouseholdGate({
  children,
  onboarding,
}: {
  children: ReactNode;
  onboarding: ReactNode;
}) {
  const { data, isLoading, isError, refetch } = useHouseholds();
  if (isLoading) return <ShellSkeleton />;
  if (isError)
    return (
      <div className="hv-card mt-6 p-6 text-center">
        <p className="font-bold">{t("Couldn't load household data.")}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="tap mt-3 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white"
        >
          {t("Try again")}
        </button>
      </div>
    );
  if (!data?.length) return <>{onboarding}</>;
  return <>{children}</>;
}

export function ShellSkeleton() {
  return (
    <div className="mt-2 space-y-3" aria-busy="true" aria-label={t("Loading")}>
      <div className="h-44 animate-pulse rounded-[28px] bg-sage/40" />
      <div className="grid grid-cols-4 gap-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-square animate-pulse rounded-[20px] bg-line/70"
          />
        ))}
      </div>
      <div className="h-20 animate-pulse rounded-[24px] bg-line/60" />
      <div className="h-20 animate-pulse rounded-[24px] bg-line/60" />
    </div>
  );
}
