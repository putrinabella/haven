"use client";
import { t } from "@/shared/i18n";
import { btn, Empty, ErrorCard, Loading } from "@/shared/ui/kit";
import { formatDay } from "@/shared/utils/format";
import { useActivity, type ActivityEntry } from "../api";
import { ActivityList } from "./ActivityList";

const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-CA");

/** Everything the household did, newest first, grouped by day, with "load more". */
export function ActivityScreen() {
  const q = useActivity();
  if (q.isPending) return <Loading rows={5} />;
  if (q.isError) return <ErrorCard onRetry={() => void q.refetch()} />;

  const all = q.data.pages.flat();
  if (!all.length)
    return <Empty>{t("No activity yet. Start logging something!")}</Empty>;
  const days: [string, ActivityEntry[]][] = [];
  for (const a of all) {
    const d = dayOf(a.createdAt);
    const last = days[days.length - 1];
    if (last?.[0] === d) last[1].push(a);
    else days.push([d, [a]]);
  }
  const today = dayOf(new Date().toISOString());

  return (
    <div className="fade-in mx-auto max-w-2xl">
      {days.map(([d, items]) => (
        <section key={d} className="mb-4">
          <h3 className="mb-2 text-xs font-bold tracking-wide text-slate uppercase">
            {d === today ? t("Today") : formatDay(d, true)}
          </h3>
          <ActivityList items={items} />
        </section>
      ))}
      {q.hasNextPage && (
        <button
          type="button"
          disabled={q.isFetchingNextPage}
          onClick={() => void q.fetchNextPage()}
          className={`${btn.soft} w-full`}
        >
          {q.isFetchingNextPage ? t("Loading…") : t("Load more")}
        </button>
      )}
    </div>
  );
}
