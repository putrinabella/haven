import type { Metadata } from "next";
import { MoreScreen } from "@/features/settings/components/MoreScreen";

export const metadata: Metadata = { title: "More" };

export default function MorePage() {
  return <MoreScreen />;
}
