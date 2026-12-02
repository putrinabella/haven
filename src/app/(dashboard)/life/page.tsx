import type { Metadata } from "next";
import { LifeScreen } from "@/features/life/components/LifeScreen";

export const metadata: Metadata = { title: "Life" };

export default function Page() {
  return <LifeScreen />;
}
