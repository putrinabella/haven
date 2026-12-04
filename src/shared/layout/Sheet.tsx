"use client";
import { t } from "@/shared/i18n";
import { useEffect, useRef, type ReactNode } from "react";
import { XIcon } from "@phosphor-icons/react";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/**
 * Bottom sheet on phones, centered dialog on tablet/desktop. Built on <dialog>, so focus is trapped,
 * Escape closes it and the page behind is inert.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="haven-sheet m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-ink/45 md:m-auto md:max-w-lg"
    >
      <div
        className="hv-sheet-panel max-h-[85dvh] overflow-y-auto rounded-t-[28px] bg-ivory p-5 md:rounded-[28px]"
        style={{
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)",
        }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded bg-line md:hidden" />
        {title && (
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">{t(title)}</h2>
            <button
              type="button"
              onClick={onClose}
              className="tap grid hit h-9 w-9 place-items-center rounded-full border border-line bg-surf"
              aria-label={t("Close")}
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        )}
        {open && children}
      </div>
    </dialog>
  );
}
