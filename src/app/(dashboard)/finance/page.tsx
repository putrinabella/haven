import type { Metadata } from "next";
import { FinanceScreen } from "@/features/finance/components/FinanceScreen";

export const metadata: Metadata = { title: "Finance" };

export default function Page() {
  return <FinanceScreen />;
}
