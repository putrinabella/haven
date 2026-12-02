import type { Metadata } from "next";
import { ComingSoon } from "@/shared/layout/ComingSoon";

export const metadata: Metadata = { title: "Beauty" };

export default function Page() {
  return (
    <ComingSoon
      section="/beauty"
      note="Stok produk dan botol yang sedang dipakai, kategori, toko dan wishlist. Tampilan menyusul."
    />
  );
}
