import type { Metadata } from "next";
import { ComingSoon } from "@/shared/layout/ComingSoon";

export const metadata: Metadata = { title: "Calendar" };

export default function Page() {
  return (
    <ComingSoon
      section="/calendar"
      note="Kalender gabungan: agenda, tagihan, siklus, menu dan servis aset dalam satu bulan. Data sudah tersedia lewat API, tampilan menyusul."
    />
  );
}
