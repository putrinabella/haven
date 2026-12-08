import { createCrudService } from "@/shared/service/createCrudService";
import { resourceClient } from "@/shared/service/resourceClient";
import type { CategoryCount, CustomCategory } from "./categories.types";

/**
 * REST client for /beauty/categories. `getAll` lists every category with its product count; the
 * writes are for the household's own ones.
 */
export const categoriesService =
  createCrudService<CustomCategory>("/beauty/categories");
export const getCategoryCounts = () =>
  categoriesService.getAll<CategoryCount[]>();
/** Leaves a built-in category out of the picker (or offers it again). */
export const setCategoryHidden = (body: {
  category: string;
  hidden: boolean;
}) =>
  resourceClient.send<{ category: string; hidden: boolean }>(
    "PUT",
    "/beauty/categories/hidden",
    body,
  );
