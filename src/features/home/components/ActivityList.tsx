"use client";
import IconRenderer from "@/shared/components/IconRenderer";
import { timeAgo } from "@/shared/utils/format";
import type { ActivityEntry } from "../api";

/** Activity rows (icon, what happened, who, when), used on Home and on /activity. */
export function ActivityList({ items }: { items: ActivityEntry[] }) {
  return (
    <div className="hv-card space-y-4 p-4">
      {items.map((a) => (
        <div key={a.id} className="flex items-center gap-3">
          <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-sage/50 text-forest">
            <IconRenderer
              name={a.iconSlug || "sparkle"}
              size={16}
              weight="regular"
            />
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium">
            {a.title}
            {a.actorName && (
              <span className="block text-[11px] text-slate">
                {a.actorName}
              </span>
            )}
          </span>
          <span className="flex-none text-[11px] text-slate">
            {timeAgo(a.createdAt)}
          </span>
        </div>
      ))}
    </div>
  );
}
