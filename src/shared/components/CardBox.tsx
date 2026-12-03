"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/*
 * Haven's card surface (`.hv-card`: white, soft border, rounded, gentle shadow; the chosen design style
 * restyles it). Becomes a link with `href` or a button with `onClick`, and gets the press animation then.
 */

export type CardTone = "surf" | "sage" | "blush" | "butter" | "mist" | "forest";

const TONE: Record<CardTone, string> = {
  surf: "",
  sage: "!bg-mint",
  blush: "!bg-blush/60",
  butter: "!bg-butter/70",
  mist: "!bg-mist",
  forest: "!bg-forest text-white",
};

const PAD = { none: "", sm: "p-3", md: "p-4", lg: "p-6" } as const;

interface CardBoxProps {
  children: ReactNode;
  tone?: CardTone;
  padding?: keyof typeof PAD;
  href?: string;
  onClick?: () => void;
  /** Accessible name when the card is a button or link without readable text. */
  label?: string;
  className?: string;
}

export default function CardBox({
  children,
  tone = "surf",
  padding = "md",
  href,
  onClick,
  label,
  className = "",
}: CardBoxProps) {
  const pressable = Boolean(href || onClick);
  const cls = `hv-card ${TONE[tone]} ${PAD[padding]} ${pressable ? "tap block w-full text-left" : ""} ${className}`;

  if (href)
    return (
      <Link href={href} className={cls} aria-label={label}>
        {children}
      </Link>
    );
  if (onClick)
    return (
      <button
        type="button"
        onClick={onClick}
        className={cls}
        aria-label={label}
      >
        {children}
      </button>
    );
  return <div className={cls}>{children}</div>;
}
