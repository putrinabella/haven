"use client";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";
import CardBox from "./CardBox";

/** Page-level loading state. For lists inside a screen prefer the skeleton `Loading` from kit. */
export function IndicatorLoading({
  text = "Just a moment…",
  compact = false,
}: {
  text?: string;
  compact?: boolean;
}) {
  return (
    <CardBox
      padding={compact ? "md" : "lg"}
      className={`flex flex-col items-center justify-center gap-3 text-center ${compact ? "" : "min-h-60"}`}
    >
      <div role="status" aria-live="polite" className="contents">
        <CircleNotchIcon
          className="h-10 w-10 animate-spin text-forest"
          weight="bold"
          aria-hidden
        />
        <p className="text-sm font-bold text-slate">{t(text)}</p>
      </div>
    </CardBox>
  );
}
