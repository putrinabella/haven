"use client";
import { t } from "@/shared/i18n";
import {
  activeHousehold,
  useHouseholds,
  useMe,
} from "@/shared/hooks/use-session";
import { useMembersAll } from "./useMembersAll";

/**
 * Members of the active household as select options plus a name lookup, for "who" fields
 * (bill responsible, income receiver, chore turn).
 */
export function useMemberOptions() {
  const { data: households } = useHouseholds();
  const { data: me } = useMe();
  const { data: members } = useMembersAll(activeHousehold(households)?.id);
  const nameOf = (userId: string | null | undefined) => {
    if (!userId) return t("Both of us");
    if (userId === me?.id) return t("You");
    return (
      members?.find((m) => m.userId === userId)?.displayName ?? t("Partner")
    );
  };
  return {
    me: me?.id,
    members: members ?? [],
    nameOf,
    options: (members ?? []).map((m) => ({
      value: m.userId,
      label: nameOf(m.userId),
    })),
  };
}
