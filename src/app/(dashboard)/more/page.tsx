import type { Metadata } from "next";
import { MoreScreen } from "@/features/settings/components/MoreScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "More" };

export default function MorePage() {
  return <MoreScreen />;
}
