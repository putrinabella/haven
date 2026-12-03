import type { Metadata } from "next";
import { CycleScreen } from "@/features/cycle/components/CycleScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Cycle" };

export default function Page() {
  return <CycleScreen />;
}
