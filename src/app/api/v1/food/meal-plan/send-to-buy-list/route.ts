import { mealPlanRange, missingAcross } from "@/features/food/server/meal-plan";
import { mealPlanRange as rangeBody } from "@/features/food/validation";
import { addToBuyList } from "@/features/life/server/buy-list";
import { recordActivity } from "@/server/activity";
import { defineRoute } from "@/server/route";

/** Puts every ingredient the plan for [from, to] still needs on the buy list (already listed ones are skipped). */
export const POST = defineRoute({ name: "food.mealPlan.sendToBuyList", auth: "household", body: rangeBody }, async ({ household, body }) => {
  const missing = missingAcross(await mealPlanRange(household.householdId, body.from, body.to, body.today));
  const res = await addToBuyList(household, missing);
  if (res.added.length) {
    await recordActivity(household, { kind: "food.mealPlan.sentToBuyList", title: `${res.added.length} ingredients for the meal plan to the buy list`, iconSlug: "basket" });
  }
  return { added: res.added.length, skipped: res.skipped.length, items: res.added };
});
