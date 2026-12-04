import { createProduct, products } from "@/features/beauty/server/resources";
import { productCreate } from "@/features/beauty/validation";
import { created, defineRoute } from "@/server/route";

export const { GET } = products.collection;

/** Create a product (brand by name, found or created) with its first units when `stock` is given. */
export const POST = defineRoute(
  { name: "beauty.products.create", auth: "household", body: productCreate },
  async ({ household, body }) => created(await createProduct(household, body)),
);
