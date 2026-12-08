"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { setCategoryHidden } from "../categories.service";

/** Hides a built-in category from the picker, or shows it again. */
export const useCategoryHide = () =>
  useBaseAction({
    mutationFn: setCategoryHidden,
    refresh: ["beauty"],
    message: (r) =>
      r.hidden ? "Hidden from the category list" : "Back in the category list",
  });
