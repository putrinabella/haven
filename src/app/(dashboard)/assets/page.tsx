import type { Metadata } from "next";
import { AssetsScreen } from "@/features/assets/components/AssetsScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Assets" };

export default function Page() {
  return <AssetsScreen />;
}
