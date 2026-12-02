import type { Metadata } from "next";
import { FoodScreen } from "@/features/food/components/FoodScreen";

export const metadata: Metadata = { title: "Food" };

export default function Page() {
  return <FoodScreen />;
}
