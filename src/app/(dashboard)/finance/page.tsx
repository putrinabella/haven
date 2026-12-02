import type { Metadata } from "next";
import { ComingSoon } from "@/shared/layout/ComingSoon";

export const metadata: Metadata = { title: "Finance" };

export default function Page() {
  return (
    <ComingSoon
      section="/finance"
      note="Akun, pocket budget, transaksi, tabungan, tagihan rutin dan uang rumah. Tampilan menyusul."
    />
  );
}
