import type { Metadata } from "next";
import { SettingsScreen } from "@/features/settings/components/SettingsScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <SettingsScreen />;
}
