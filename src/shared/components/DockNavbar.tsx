"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Icon } from "@phosphor-icons/react";
import { tc } from "@/shared/i18n";

export interface DockItem {
  href: string;
  label: string;
  Icon: Icon;
  /** Active only on this exact path (for a section's root). */
  exact?: boolean;
}

/**
 * A floating pill bar of links for a section's own pages (Overview · Analytics · Settings).
 * The app's main navigation lives in AppShell; this is for sub-pages inside one module.
 */
export default function DockNavbar({
  items,
  className = "",
}: {
  items: DockItem[];
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <nav
      aria-label={tc("nav", "Section")}
      className={`hv-card mx-auto flex w-full max-w-md items-center justify-around gap-1 !rounded-full p-1.5 ${className}`}
    >
      {items.map(({ href, label, Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`tap flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold ${active ? "bg-forest text-white" : "text-slate hover:text-ink"}`}
          >
            <Icon size={20} weight={active ? "fill" : "regular"} aria-hidden />
            <span className="max-sm:sr-only">{tc("nav", label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
