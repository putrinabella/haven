import type { Metadata } from "next";
import { CycleScreen } from "@/features/cycle/components/CycleScreen";

export const metadata: Metadata = { title: "Cycle" };

export default function Page() {
  return <CycleScreen />;
}
