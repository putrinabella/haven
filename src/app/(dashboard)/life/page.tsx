import type { Metadata } from "next";
import { LifeScreen } from "@/features/life/components/LifeScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Life" };

export default function Page() {
  return <LifeScreen />;
}
