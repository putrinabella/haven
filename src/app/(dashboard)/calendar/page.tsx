import type { Metadata } from "next";
import { CalendarScreen } from "@/features/calendar/components/CalendarScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Calendar" };

export default function Page() {
  return <CalendarScreen />;
}
