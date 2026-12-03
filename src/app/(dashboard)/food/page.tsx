import type { Metadata } from "next";
import { FoodScreen } from "@/features/food/components/FoodScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Food" };

export default function Page() {
  return <FoodScreen />;
}
