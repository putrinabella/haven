import { addToBuyList } from "@/features/beauty/server/resources";
import { defineRoute } from "@/server/route";
import { idParam } from "@/server/validation";

/** Put the product on the household's buy list (no duplicate while one is still unbought). */
export const POST = defineRoute(
  { name: "beauty.products.buyList", auth: "household", params: idParam },
  async ({ household, params }) => addToBuyList(household, params.id),
);
