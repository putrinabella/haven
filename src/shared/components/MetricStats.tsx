"use client";

import type { ReactNode } from "react";

export interface MetricItem {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
}

/** A row of small numbers with labels, split by thin lines (income · spent · left). */
export default function MetricStats({
  items,
  className = "",
}: {
  items: MetricItem[];
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <dl className={`grid w-full auto-cols-fr grid-flow-col ${className}`}>
      {items.map((item, i) => (
        <div
          key={item.label}
          className={`flex flex-col items-center justify-center px-2 py-1 text-center ${i ? "border-l border-line" : ""}`}
        >
          <dt className="text-xs font-bold text-slate">{item.label}</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-extrabold tabular-nums">
            {item.icon}
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
