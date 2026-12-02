import type { Metadata } from "next";
import { ComingSoon } from "@/shared/layout/ComingSoon";

export const metadata: Metadata = { title: "Cycle" };

export default function Page() {
  return (
    <ComingSoon
      section="/cycle"
      note="Fase hari ini, panduan untuk pasangan, catatan harian dan pengingat siklus. Tampilan menyusul."
    />
  );
}
