"use client";
import { t } from "@/shared/i18n";
import { useMemberOptions } from "@/features/household/members/hooks/useMemberOptions";
import type { RaterLabels } from "../../constants/fields";

/**
 * Names for the two rating slots of a meal or visit. Slot one is the member who joined first (the
 * household's creator), slot two the next, so each person always rates in the same slot.
 */
export function useRaterLabels(): RaterLabels {
  const { members, me } = useMemberOptions();
  const label = (i: 0 | 1, fallback: string) => {
    const m = members[i];
    if (!m) return t(fallback);
    if (m.userId === me) return t("Your rating");
    return m.displayName
      ? t("{name}'s rating", { name: m.displayName })
      : t(fallback);
  };
  return [label(0, "First rating"), label(1, "Second rating")];
}
