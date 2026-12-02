import type { Metadata } from "next";
import { ComingSoon } from "@/shared/layout/ComingSoon";

export const metadata: Metadata = { title: "Life" };

export default function Page() {
  return (
    <ComingSoon
      section="/life"
      note="To-do, buy list, agenda, catatan dan kenangan. Tampilan menyusul."
    />
  );
}
