import type { Metadata } from "next";
import { ActivityScreen } from "@/features/home/components/ActivityScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Activity" };

export default function Page() {
  return <ActivityScreen />;
}
