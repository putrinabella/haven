"use client";
import { ArrowClockwiseIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { t } from "@/shared/i18n";
import ActionButton from "./ActionButton";
import CardBox from "./CardBox";

/** Something failed to load. Never show raw error messages here: they may leak internals. */
export function IndicatorError({
  title = "Couldn't load data.",
  description = "Check your connection and try again. Your data is safe.",
  onRetry,
  children,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  /** Extra actions next to "Try again". */
  children?: ReactNode;
}) {
  return (
    <CardBox
      padding="lg"
      className="mt-2 flex flex-col items-center justify-center gap-3 text-center"
    >
      <div role="alert" className="contents">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blush text-terra">
          <WarningCircleIcon className="h-6 w-6" aria-hidden />
        </span>
        <div className="max-w-xs space-y-1">
          <p className="font-extrabold text-ink">{t(title)}</p>
          {description && (
            <p className="text-sm text-slate">{t(description)}</p>
          )}
        </div>
      </div>
      {(onRetry || children) && (
        <div className="flex flex-wrap justify-center gap-2">
          {onRetry && (
            <ActionButton icon={ArrowClockwiseIcon} onClick={onRetry}>
              {t("Try again")}
            </ActionButton>
          )}
          {children}
        </div>
      )}
    </CardBox>
  );
}
