import type { Metadata } from "next";
import { ComingSoon } from "@/shared/layout/ComingSoon";

export const metadata: Metadata = { title: "Aset" };

export default function Page() {
  return (
    <ComingSoon
      section="/assets"
      note="Daftar aset dengan label QR, jadwal servis dan garansi. Tampilan menyusul."
    />
  );
}
