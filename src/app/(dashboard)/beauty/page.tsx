import type { Metadata } from "next";
import { BeautyScreen } from "@/features/beauty/components/BeautyScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Beauty" };

export default function Page() {
  return <BeautyScreen />;
}
