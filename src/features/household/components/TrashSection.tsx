"use client";
import { t } from "@/shared/i18n";
import { useState } from "react";
import {
  ArrowCounterClockwiseIcon,
  ForkKnifeIcon,
  ListChecksIcon,
  SparkleIcon,
  TrashIcon,
  WalletIcon,
  type Icon,
} from "@phosphor-icons/react";
import ActionButton from "@/shared/components/ActionButton";
import {
  activeHousehold,
  useHouseholds,
  useMe,
} from "@/shared/hooks/use-session";
import { useToday } from "@/shared/hooks/use-today";
import { useToast } from "@/shared/layout/Toast";
import { ApiError } from "@/shared/service/apiFetch";
import { QueryView } from "@/shared/ui/kit";
import { formatMoney, relativeDays } from "@/shared/utils/format";
import { confirmAlert } from "@/shared/utils/showAlert";
import type { UndoablePath } from "@/shared/utils/undo";
import { useMembersAll } from "../members/hooks/useMembersAll";
import { useTrashRestore, useTrashPurge } from "../trash/hooks/useTrashActions";
import { useTrashAll } from "../trash/hooks/useTrashAll";
import type { TrashItem } from "../trash/trash.types";
import { TrashCard } from "./TrashCard";

type Group = "finance" | "life" | "food" | "beauty";

const GROUPS: Record<
  Group,
  { label: string; Icon: Icon; bg: string; fg: string }
> = {
  finance: {
    label: "Finance",
    Icon: WalletIcon,
    bg: "var(--color-mint)",
    fg: "var(--color-forest)",
  },
  life: {
    label: "Life",
    Icon: ListChecksIcon,
    bg: "var(--color-mist)",
    fg: "var(--color-slate)",
  },
  food: {
    label: "Food",
    Icon: ForkKnifeIcon,
    bg: "var(--color-butter)",
    fg: "var(--color-gold-ink)",
  },
  beauty: {
    label: "Beauty",
    Icon: SparkleIcon,
    bg: "var(--color-blush)",
    fg: "var(--color-terra)",
  },
};

/** What each kind of deleted thing is called, and which part of the app it belongs to. */
const KIND: Record<UndoablePath, [label: string, group: Group]> = {
  "/beauty/brands": ["Brand", "beauty"],
  "/beauty/units": ["Bottle", "beauty"],
  "/beauty/products": ["Product", "beauty"],
  "/beauty/wishlist": ["Wishlist item", "beauty"],
  "/beauty/categories": ["Beauty category", "beauty"],
  "/finance/income-plans": ["Income plan", "finance"],
  "/finance/bills": ["Bill", "finance"],
  "/finance/goals": ["Savings target", "finance"],
  "/finance/transactions": ["Transaction", "finance"],
  "/finance/pockets": ["Pocket", "finance"],
  "/finance/categories": ["Category", "finance"],
  "/finance/accounts": ["Account", "finance"],
  "/finance/transfers": ["Transfer", "finance"],
  "/finance/recurring": ["Recurring transaction", "finance"],
  "/food/places": ["Place", "food"],
  "/food/recipes": ["Recipe", "food"],
  "/food/logs": ["Food log", "food"],
  "/food/pantry": ["Pantry item", "food"],
  "/life/chores": ["Chore", "life"],
  "/life/tasks": ["Task", "life"],
  "/life/notes": ["Note", "life"],
  "/life/events": ["Event", "life"],
  "/life/buy-items": ["Buy list item", "life"],
  "/life/memories": ["Memory", "life"],
};

const keyOf = (i: TrashItem) => `${i.path}:${i.id}`;
const nameOf = (i: TrashItem) => i.title?.trim() || t(KIND[i.path][0]);

/** Turns an API refusal into a message the person can act on. */
function errorText(e: unknown, action: "restore" | "erase") {
  const status = e instanceof ApiError ? e.status : 0;
  if (status === 404) return t("It's no longer in the trash");
  if (status === 403)
    return t("Only the household owner can erase things for good");
  if (status === 409)
    return action === "restore"
      ? t("Something with the same name already exists. Rename that one first")
      : t("Something else still uses this. Restore or delete that first");
  return t("Couldn't save. Try again");
}

/**
 * Everything deleted in this household that is still in the trash: bring things back one by one or all
 * at once; the owner can also erase one thing for good, or empty the whole trash (behind the sums).
 */
export function TrashSection() {
  const trash = useTrashAll();
  const { data: households } = useHouseholds();
  const house = activeHousehold(households);
  const owner = house?.role === "owner";
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate">
        {t(
          "Deleted things wait here until you bring them back or erase them for good.",
        )}{" "}
        {!owner && t("Only the household owner can erase things for good.")}
      </p>
      <QueryView query={trash} rows={3}>
        {(items) =>
          items.length ? (
            <TrashList items={items} owner={owner} householdId={house?.id} />
          ) : (
            <div className="hv-card p-6 text-center">
              <TrashIcon className="mx-auto h-8 w-8 text-slate/60" />
              <p className="mt-2 text-sm font-bold">
                {t("The trash is empty")}
              </p>
              <p className="text-xs text-slate">
                {t("Things you delete show up here for a while.")}
              </p>
            </div>
          )
        }
      </QueryView>
      {owner && (trash.data?.length ?? 0) > 0 && (
        <TrashCard count={trash.data?.length ?? 0} />
      )}
    </div>
  );
}

function TrashList({
  items,
  owner,
  householdId,
}: {
  items: TrashItem[];
  owner: boolean;
  householdId?: string;
}) {
  const [group, setGroup] = useState<Group | "all">("all");
  const [busy, setBusy] = useState<string | null>(null);
  const restore = useTrashRestore();
  const purge = useTrashPurge();
  const toast = useToast();
  const { today } = useToday();
  const { data: me } = useMe();
  const { data: members } = useMembersAll(householdId);

  const counts = new Map<Group, number>();
  for (const i of items) {
    const g = KIND[i.path][1];
    counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  const shown =
    group === "all" ? items : items.filter((i) => KIND[i.path][1] === group);

  const who = (userId: string | null) => {
    if (!userId) return null;
    if (userId === me?.id) return t("you");
    return members?.find((m) => m.userId === userId)?.displayName ?? null;
  };
  const when = (iso: string) => {
    const d = new Date(iso);
    const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const days = Math.round(
      (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${local}T00:00:00Z`)) /
        86_400_000,
    );
    return relativeDays(-days);
  };

  const restoreOne = async (i: TrashItem) => {
    setBusy(keyOf(i));
    try {
      await restore(i);
      toast(t("{name} is back", { name: nameOf(i) }));
    } catch (e) {
      toast(errorText(e, "restore"));
    } finally {
      setBusy(null);
    }
  };

  const eraseOne = async (i: TrashItem) => {
    const ok = await confirmAlert({
      title: t("Erase “{name}” for good?", { name: nameOf(i) }),
      text: t("It can't be brought back after this."),
      confirmButtonText: "Erase for good",
      confirmButtonColor: "error",
    });
    if (!ok) return;
    setBusy(keyOf(i));
    try {
      await purge(i);
      toast(t("Erased for good"));
    } catch (e) {
      toast(errorText(e, "erase"));
    } finally {
      setBusy(null);
    }
  };

  const restoreAll = async () => {
    const ok = await confirmAlert({
      title: t("Restore all {n}?", { n: shown.length }),
      text: t("They go back to where they were deleted from."),
      confirmButtonText: "Restore all",
    });
    if (!ok) return;
    setBusy("all");
    let failed = 0;
    // One at a time, oldest first, so things come back before what was deleted after them.
    for (const i of [...shown].reverse()) {
      try {
        await restore(i);
      } catch {
        failed++;
      }
    }
    setBusy(null);
    const back = shown.length - failed;
    toast(
      failed
        ? t("{n} restored, {m} couldn't be", { n: back, m: failed })
        : t("{n} restored", { n: back }),
    );
  };

  return (
    <>
      <div className="hs -mx-5 flex gap-2 px-5 md:-mx-8 md:px-8 lg:mx-0 lg:px-0">
        <FilterChip
          on={group === "all"}
          onClick={() => setGroup("all")}
          label={`${t("All")} · ${items.length}`}
        />
        {(Object.keys(GROUPS) as Group[])
          .filter((g) => counts.has(g))
          .map((g) => (
            <FilterChip
              key={g}
              on={group === g}
              onClick={() => setGroup(g)}
              label={`${t(GROUPS[g].label)} · ${counts.get(g)}`}
            />
          ))}
      </div>
      <div className="hv-card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <span className="text-xs font-bold text-slate">
            {t("{n} in the trash", { n: shown.length })}
          </span>
          <ActionButton
            variant="soft"
            size="sm"
            icon={ArrowCounterClockwiseIcon}
            onClick={restoreAll}
            loading={busy === "all"}
            disabled={busy !== null}
          >
            {t("Restore all")}
          </ActionButton>
        </div>
        <ul className="divide-y divide-line">
          {shown.map((i) => {
            const [kind, g] = KIND[i.path];
            const G = GROUPS[g];
            const by = who(i.deletedBy);
            const meta = [
              t(kind),
              i.amount ? formatMoney(i.amount) : null,
              by
                ? t("deleted {when} by {name}", {
                    when: when(i.deletedAt).toLowerCase(),
                    name: by,
                  })
                : t("deleted {when}", {
                    when: when(i.deletedAt).toLowerCase(),
                  }),
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={keyOf(i)} className="flex items-center gap-3 px-4 py-3">
                <span
                  className="grid h-9 w-9 flex-none place-items-center rounded-xl"
                  style={{ background: G.bg, color: G.fg }}
                >
                  <G.Icon className="h-4.5 w-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{nameOf(i)}</b>
                  <span className="line-clamp-2 text-xs text-slate">
                    {meta}
                  </span>
                </span>
                <ActionButton
                  variant="soft"
                  size="sm"
                  icon={ArrowCounterClockwiseIcon}
                  onClick={() => restoreOne(i)}
                  loading={busy === keyOf(i)}
                  disabled={busy !== null}
                  aria-label={t("Restore {name}", { name: nameOf(i) })}
                >
                  {/* Icon only on phones, so the name and details get the room. */}
                  <span className="hidden sm:inline">{t("Restore")}</span>
                </ActionButton>
                {owner && (
                  <button
                    type="button"
                    onClick={() => eraseOne(i)}
                    disabled={busy !== null}
                    className="tap grid h-9 w-9 flex-none place-items-center rounded-full text-terra disabled:opacity-50"
                    aria-label={t("Erase {name} for good", {
                      name: nameOf(i),
                    })}
                  >
                    <TrashIcon className="h-4.5 w-4.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

function FilterChip({
  on,
  onClick,
  label,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`tap flex-none rounded-full border px-3.5 py-2 text-xs font-bold ${on ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
    >
      {label}
    </button>
  );
}
