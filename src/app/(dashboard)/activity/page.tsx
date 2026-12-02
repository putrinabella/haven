import type { Metadata } from "next";
import { ActivityScreen } from "@/features/home/components/ActivityScreen";

export const metadata: Metadata = { title: "Aktivitas" };

export default function Page() {
  return <ActivityScreen />;
}
