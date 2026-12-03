"use client";
import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import type { ElementType, ReactNode } from "react";
import { t, tx } from "@/shared/i18n";
import ActionButton from "./ActionButton";
import CardBox from "./CardBox";

/** "Nothing here yet", with an optional first action ("Add the first bill"). */
export function IndicatorEmpty({
  title = "Nothing here yet",
  description,
  icon: Icon = MagnifyingGlassIcon,
  actionLabel = "Add the first one",
  onAction,
  compact = false,
}: {
  /** null: description only. */
  title?: string | null;
  description?: ReactNode;
  icon?: ElementType;
  actionLabel?: string;
  onAction?: () => void;
  /** Plain text block without a card, for empty lists inside a screen. */
  compact?: boolean;
}) {
  const body = (
    <>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-slate">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <div className="max-w-xs space-y-1">
        {title && <p className="font-extrabold text-ink">{t(title)}</p>}
        {description && <p className="text-sm text-slate">{tx(description)}</p>}
      </div>
      {onAction && (
        <ActionButton icon={PlusIcon} onClick={onAction}>
          {t(actionLabel)}
        </ActionButton>
      )}
    </>
  );
  return compact ? (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      {body}
    </div>
  ) : (
    <CardBox
      padding="lg"
      className="flex flex-col items-center justify-center gap-3 text-center"
    >
      {body}
    </CardBox>
  );
}
