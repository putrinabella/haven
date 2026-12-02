import type { Metadata } from "next";
import { AssetsScreen } from "@/features/assets/components/AssetsScreen";

export const metadata: Metadata = { title: "Aset" };

export default function Page() {
  return <AssetsScreen />;
}
