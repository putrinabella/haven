"use client";
import { t } from "@/shared/i18n";
import { TrashIcon } from "@phosphor-icons/react";
import ActionButton from "@/shared/components/ActionButton";
import { activeHousehold, useHouseholds } from "@/shared/hooks/use-session";
import { confirmAlert } from "@/shared/utils/showAlert";
import { useHouseholdsPurge } from "../households/hooks/useHouseholdsPurge";

/**
 * Deleting moves things to the trash so Undo works; this erases the trash for good. Only the
 * household owner sees it, matching the API.
 */
export function TrashCard() {
  const { data: households } = useHouseholds();
  const house = activeHousehold(households);
  const purge = useHouseholdsPurge();
  if (!house || house.role !== "owner") return null;

  const empty = async () => {
    const ok = await confirmAlert({
      title: t("Empty the trash?"),
      text: t(
        "Everything deleted in this household is erased for good, for both of you. This can't be undone.",
      ),
      confirmButtonText: "Empty trash",
      confirmButtonColor: "error",
    });
    if (ok) await purge(house.id);
  };

  return (
    <div className="hv-card p-4">
      <p className="text-sm text-slate">
        {t(
          "Deleted things stay in the trash so they can be brought back. Empty it to erase them for good.",
        )}
      </p>
      <ActionButton
        variant="danger"
        icon={TrashIcon}
        onClick={empty}
        loading={purge.isPending}
        className="mt-3 w-full"
      >
        {t("Empty trash")}
      </ActionButton>
    </div>
  );
}
