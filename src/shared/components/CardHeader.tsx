"use client";

import type { ElementType, ReactNode } from "react";
import CardBox, { type CardTone } from "./CardBox";

/** Big intro card for the top of a page: icon tile, title and a short description. */
export default function CardHeader({
  title,
  description,
  icon: Icon,
  tone = "sage",
  className = "",
}: {
  title: string;
  description?: ReactNode;
  icon?: ElementType;
  tone?: CardTone;
  className?: string;
}) {
  return (
    <CardBox tone={tone} className={`flex items-center gap-4 ${className}`}>
      {Icon && (
        <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-surf/70 text-forest">
          <Icon size={26} aria-hidden />
        </span>
      )}
      <div className="min-w-0">
        <h1 className="text-xl font-extrabold">{title}</h1>
        {description && (
          <p className="mt-0.5 text-sm opacity-80">{description}</p>
        )}
      </div>
    </CardBox>
  );
}
