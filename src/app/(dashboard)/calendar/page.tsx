import type { Metadata } from "next";
import { CalendarScreen } from "@/features/calendar/components/CalendarScreen";

export const metadata: Metadata = { title: "Calendar" };

export default function Page() {
  return <CalendarScreen />;
}
