import type { Metadata } from "next";
import { ComingSoon } from "@/shared/layout/ComingSoon";

export const metadata: Metadata = { title: "Food" };

export default function Page() {
  return (
    <ComingSoon
      section="/food"
      note="Food log, tempat ingin dikunjungi, resep, meal plan dan pantry. Tampilan menyusul."
    />
  );
}
