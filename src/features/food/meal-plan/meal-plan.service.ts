import { resourceClient } from "@/shared/service/resourceClient";
import type { MealPlan, MealSlot } from "./meal-plan.types";

const PATH = "/food/meal-plan";
type Week = { from: string; to: string; today: string };

/** REST client for /food/meal-plan: one dish per day and slot. */
export const mealPlanService = {
  get: (week: Week) => resourceClient.get<MealPlan>(PATH, week),
  /** Puts a recipe on a day (replaces what was there). */
  set: (body: { plannedOn: string; slot: MealSlot; recipeId: string }) =>
    resourceClient.send("PUT", PATH, body),
  clear: (plannedOn: string, slot: MealSlot) =>
    resourceClient.send(
      "DELETE",
      `${PATH}?plannedOn=${plannedOn}&slot=${slot}`,
    ),
  /** Fills the empty days from the pantry-friendliest recipes. */
  autofill: (body: Week & { slot: MealSlot }) =>
    resourceClient.send("POST", `${PATH}/autofill`, body),
  /** Puts every missing ingredient of the week on the buy list. */
  sendToBuyList: (week: Week) =>
    resourceClient.send("POST", `${PATH}/send-to-buy-list`, week),
};
