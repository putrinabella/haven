"use client";
import { t } from "@/shared/i18n";
import { CheckCircleIcon, HouseIcon } from "@phosphor-icons/react";
import { useHouseholds } from "@/shared/hooks/use-session";
import { useToast } from "@/shared/layout/Toast";
import { useHouseholdsSwitch } from "../households/hooks/useHouseholdsSwitch";

const ROLE: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

/** Every household the user belongs to; tapping one makes it the active household. */
export function HouseholdSwitcher() {
  const { data: households } = useHouseholds();
  const sw = useHouseholdsSwitch();
  const toast = useToast();
  return (
    <div className="hv-card divide-y divide-line">
      {households?.map((h) => (
        <button
          key={h.id}
          type="button"
          disabled={h.isActive || sw.isPending}
          onClick={() =>
            sw.mutate(h.id, {
              onSuccess: () => toast(t("Now in {name}", { name: h.name })),
            })
          }
          className="tap flex w-full items-center gap-3 p-4 text-left disabled:cursor-default"
        >
          <span
            className={`grid h-10 w-10 flex-none place-items-center rounded-2xl ${h.isActive ? "bg-forest text-white" : "bg-sage/50 text-forest"}`}
          >
            <HouseIcon className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <b className="block text-sm">{h.name}</b>
            <span className="text-xs text-slate">{t(ROLE[h.role])}</span>
          </span>
          {h.isActive ? (
            <span className="flex items-center gap-1 text-xs font-bold text-forest">
              <CheckCircleIcon className="h-4 w-4" weight="fill" />{" "}
              {t("Active")}
            </span>
          ) : (
            <span className="text-xs font-bold text-slate">{t("Switch")}</span>
          )}
        </button>
      ))}
    </div>
  );
}
