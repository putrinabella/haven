import { createCrudService } from "@/shared/service/createCrudService";
import type { CategoryCount, CustomCategory } from "./categories.types";

/**
 * REST client for /beauty/categories. `getAll` lists every category with its product count; the
 * writes are for the household's own ones.
 */
export const categoriesService =
  createCrudService<CustomCategory>("/beauty/categories");
export const getCategoryCounts = () =>
  categoriesService.getAll<CategoryCount[]>();
