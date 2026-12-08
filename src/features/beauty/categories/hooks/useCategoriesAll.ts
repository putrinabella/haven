"use client";
import { t } from "@/shared/i18n";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import type { Option, Values } from "@/shared/ui/form";
import { CATEGORIES } from "../../constants/options";
import { getCategoryCounts } from "../categories.service";
import type { BeautyCategory, CategoryCount } from "../categories.types";

export const useCategoriesAll = () =>
  useBaseAll({
    queryKey: queryKeys.beauty.categories.list(),
    fetcher: getCategoryCounts,
  });

const isBuiltIn = (key: string): key is BeautyCategory =>
  Object.hasOwn(CATEGORIES, key);

/**
 * Names, icons and form options for every category key, the household's own included. A key that is
 * not known (yet) reads as "Other".
 */
export function useCategoryInfo() {
  const all = useCategoriesAll();
  const rows: CategoryCount[] = all.data ?? [];
  const own = new Map(rows.filter((r) => r.id).map((r) => [r.category, r]));
  const name = (key: string) =>
    isBuiltIn(key)
      ? t(CATEGORIES[key][0])
      : (own.get(key)?.name ?? t(CATEGORIES.other[0]));
  const icon = (key: string) =>
    isBuiltIn(key)
      ? CATEGORIES[key][1]
      : (own.get(key)?.iconSlug ?? CATEGORIES.other[1]);
  const keys = rows.length
    ? rows.map((r) => r.category)
    : (Object.keys(CATEGORIES) as string[]);
  const hidden = new Set(rows.filter((r) => r.hidden).map((r) => r.category));
  const optionOf = (k: string): Option => ({
    value: k,
    label: isBuiltIn(k) ? CATEGORIES[k][0] : name(k),
  });
  // Hidden built-ins stay out of the picker, unless the item being edited is in one.
  const options = (values: Values): Option[] =>
    keys.filter((k) => !hidden.has(k) || values.category === k).map(optionOf);
  return { name, icon, options, rows };
}
