"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { XIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";

/*
 * Centred dialog for short decisions (confirm, alert). Forms and longer content use the bottom
 * Sheet instead. Closes on Escape and on a tap outside, locks page scroll and moves focus inside.
 */

const WIDTH = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
} as const;

interface ModalBoxProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** Buttons row at the bottom. */
  footer?: ReactNode;
  maxWidth?: keyof typeof WIDTH;
  /** Hide the × button (alerts that must be answered with the footer buttons). */
  hideClose?: boolean;
  className?: string;
}

export default function ModalBox({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = "md",
  hideClose = false,
  className = "",
}: ModalBoxProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus the first button (the safe choice comes first) so Enter / Escape work right away.
    panel.current
      ?.querySelector<HTMLElement>("[data-autofocus], button, input")
      ?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fade-in fixed inset-0 z-[70] flex items-center justify-center bg-ink/30 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        onClick={(e) => e.stopPropagation()}
        className={`hv-card flex max-h-[85vh] w-full flex-col p-5 ${WIDTH[maxWidth]} ${className}`}
      >
        {(title || subtitle || !hideClose) && (
          <div className="mb-3 flex shrink-0 items-start justify-between gap-4">
            <div>
              {subtitle && (
                <span className="mb-0.5 block text-xs font-bold uppercase tracking-wider text-slate">
                  {subtitle}
                </span>
              )}
              {title && (
                <h2 id={titleId} className="text-lg font-extrabold text-ink">
                  {title}
                </h2>
              )}
            </div>
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={t("Close")}
                className="tap grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mist text-slate hover:text-ink"
              >
                <XIcon size={16} weight="bold" />
              </button>
            )}
          </div>
        )}
        <div className="flex flex-col gap-3 overflow-y-auto">{children}</div>
        {footer && <div className="mt-5 flex shrink-0 gap-2">{footer}</div>}
      </div>
    </div>
  );
}
