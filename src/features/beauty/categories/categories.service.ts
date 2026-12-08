import { resourceClient } from "@/shared/service/resourceClient";
import type { CategoryCount } from "./categories.types";

/** REST client for /beauty/categories: products and low stock per category. */
export const categoriesService = {
  getAll: () => resourceClient.get<CategoryCount[]>("/beauty/categories"),
};
