"use client";

import type { ElementType, ReactNode } from "react";
import CardBox, { type CardTone } from "./CardBox";

/** A card with a titled header row (and an optional action on the right) above its content. */
export default function CardSection({
  children,
  title,
  icon: Icon,
  action,
  tone = "surf",
  align = "left",
  className = "",
  bodyClassName = "",
}: {
  children?: ReactNode;
  title: string;
  icon?: ElementType;
  action?: ReactNode;
  tone?: CardTone;
  align?: "left" | "center";
  className?: string;
  bodyClassName?: string;
}) {
  const center = align === "center";
  return (
    <CardBox
      tone={tone}
      padding="none"
      className={`overflow-hidden ${className}`}
    >
      <div
        className={`flex items-center gap-2 border-b border-line px-4 py-3 ${center ? "justify-center" : ""}`}
      >
        {Icon && <Icon size={18} className="text-forest" aria-hidden />}
        <h2 className="text-[15px] font-extrabold">{title}</h2>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <div className={`p-4 ${center ? "text-center" : ""} ${bodyClassName}`}>
        {children}
      </div>
    </CardBox>
  );
}
