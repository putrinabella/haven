import type { Metadata } from "next";
import { FinanceScreen } from "@/features/finance/components/FinanceScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Finance" };

export default function Page() {
  return <FinanceScreen />;
}
