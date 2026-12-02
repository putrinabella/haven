import type { Metadata } from "next";
import { BeautyScreen } from "@/features/beauty/components/BeautyScreen";

export const metadata: Metadata = { title: "Beauty" };

export default function Page() {
  return <BeautyScreen />;
}
