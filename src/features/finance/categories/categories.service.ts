import { createCrudService } from "@/shared/service/createCrudService";
import type { Category } from "./categories.types";

/** REST client for /finance/categories. */
export const categoriesService = createCrudService<Category>(
  "/finance/categories",
);
