"use client";

import Link from "next/link";
import type { ComponentProps, ElementType, MouseEvent, ReactNode } from "react";
import { CircleNotchIcon } from "@phosphor-icons/react";
import IconRenderer from "./IconRenderer";

/*
 * The one button of the app. Renders a <button>, an in-app <Link> (`to`) or an external <a> (`href`),
 * always with the same pill look, so every action reads the same on every screen and follows the
 * chosen design style (themes.css restyles the bg-forest / bg-sage / bg-surf classes used here).
 */

export type ButtonVariant = "primary" | "soft" | "ghost" | "danger" | "dashed";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "rounded-full bg-forest text-white hover:bg-forest-deep",
  soft: "rounded-full bg-sage/60 text-forest hover:bg-sage/80",
  ghost: "rounded-full border border-line bg-surf text-slate hover:text-ink",
  danger: "rounded-full bg-blush text-terra hover:bg-blush/80",
  // The "+ Add ..." bar on top of lists: a dashed box rather than a pill.
  dashed:
    "rounded-2xl border-2 border-dashed border-sage bg-surf/60 text-forest hover:bg-sage/20",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "gap-1 px-3 py-1.5 text-xs",
  md: "gap-1.5 px-4 py-2.5 text-sm",
  lg: "gap-2 px-5 py-3 text-sm",
};

const ICON_SIZE: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 18 };

/** Class string for elements that must look like a button but can't be one (a <label> around a file input). */
export const buttonClass = (
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  block = false,
) =>
  `tap inline-flex items-center justify-center font-bold disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60 ${VARIANT[variant]} ${SIZE[size]} ${block ? "w-full" : ""}`;

type ActionButtonProps = {
  /** In-app route: rendered as a Next <Link>. */
  to?: string;
  /** External URL or file: rendered as <a target="_blank">. */
  href?: string;
  /** A Phosphor icon component, or a slug for IconRenderer ("piggy-bank"). */
  icon?: ElementType | string;
  /** Icon after the label instead of before it. */
  iconRight?: boolean;
  label?: ReactNode;
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Full width. */
  block?: boolean;
  type?: "button" | "submit" | "reset";
  /** Shown on hover and used as the accessible name of icon-only buttons. */
  tooltip?: string;
  loading?: boolean;
  /** Text while loading; the label stays when omitted, next to a spinner. */
  loadingLabel?: string;
  /** 0..100: shows an upload-style progress fill while loading. */
  progress?: number;
  disabled?: boolean;
  className?: string;
  onClick?: (e: MouseEvent) => unknown;
} & Pick<ComponentProps<"button">, "aria-label" | "aria-pressed" | "form">;

export default function ActionButton({
  to,
  href,
  icon,
  iconRight = false,
  label,
  children,
  variant = "primary",
  size = "md",
  block = false,
  type = "button",
  tooltip,
  loading = false,
  loadingLabel,
  progress,
  disabled = false,
  className = "",
  onClick,
  ...aria
}: ActionButtonProps) {
  const isDisabled = loading || disabled;
  const text = label ?? children;
  const iconSize = ICON_SIZE[size];

  const iconNode = loading ? (
    <CircleNotchIcon size={iconSize} className="animate-spin" aria-hidden />
  ) : typeof icon === "string" ? (
    <IconRenderer name={icon} size={iconSize} />
  ) : icon ? (
    (() => {
      const I = icon;
      return <I size={iconSize} weight="bold" aria-hidden />;
    })()
  ) : null;

  const body = (
    <>
      {progress !== undefined && loading && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 bg-white/20 transition-[width] duration-300"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      )}
      {!iconRight && iconNode}
      {(loading && loadingLabel) || text ? (
        <span className="relative min-w-0 truncate">
          {loading && loadingLabel
            ? progress !== undefined
              ? `${loadingLabel} ${Math.round(progress)}%`
              : loadingLabel
            : text}
        </span>
      ) : null}
      {iconRight && iconNode}
    </>
  );

  const common = {
    className: `${buttonClass(variant, size, block)} ${progress !== undefined ? "relative overflow-hidden" : ""} ${className}`,
    title: tooltip,
    "aria-label": aria["aria-label"] ?? (text ? undefined : tooltip),
    "aria-busy": loading || undefined,
  };

  if ((to || href) && !isDisabled) {
    if (to)
      return (
        <Link href={to} {...common} onClick={onClick}>
          {body}
        </Link>
      );
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        {...common}
        onClick={onClick}
      >
        {body}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-pressed={aria["aria-pressed"]}
      form={aria.form}
      onClick={onClick}
      {...common}
    >
      {body}
    </button>
  );
}
