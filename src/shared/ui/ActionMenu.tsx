"use client";
import { useEffect, useRef, useState } from "react";
import { DotsThreeIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";

export interface MenuAction {
  label: string;
  onClick: () => void;
  danger?: boolean;
}

/** A "⋯" button with a small list of less common actions. Closes on choice, outside tap or Escape. */
export function ActionMenu({
  actions,
  label = "More actions",
  placement = "up",
}: {
  actions: MenuAction[];
  label?: string;
  /** "down" for menus near the top of the screen, e.g. in a page header. */
  placement?: "up" | "down";
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!actions.length) return null;
  return (
    <span ref={box} className="relative">
      <button
        type="button"
        aria-label={t(label)}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="tap grid hit h-9 w-9 place-items-center rounded-full border border-line text-slate"
      >
        <DotsThreeIcon className="h-5 w-5" weight="bold" />
      </button>
      {open && (
        <span
          role="menu"
          className={`absolute right-0 ${placement === "down" ? "top-11" : "bottom-11"} z-30 flex min-w-40 flex-col overflow-hidden rounded-2xl border border-line bg-surf py-1 shadow-lg`}
        >
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                a.onClick();
              }}
              className={`px-4 py-2.5 text-left text-sm font-bold hover:bg-sage/25 ${a.danger ? "text-terra" : "text-ink"}`}
            >
              {t(a.label)}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
