import { createCrudService } from "@/shared/service/createCrudService";
import type { Brand } from "./brands.types";

/** REST client for /beauty/brands. */
export const brandsService = createCrudService<Brand>("/beauty/brands");
