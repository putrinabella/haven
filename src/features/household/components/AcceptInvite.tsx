"use client";
import { useRouter } from "next/navigation";
import { HeartIcon } from "@phosphor-icons/react";
import { ApiError } from "@/shared/service/apiFetch";
import { useAcceptInvite } from "../api";

export function AcceptInvite({ token, name }: { token: string; name: string }) {
  const router = useRouter();
  const accept = useAcceptInvite();
  const error =
    accept.error instanceof ApiError && accept.error.status === 404
      ? "Link undangan ini tidak berlaku: sudah dipakai, dibatalkan, atau lewat 7 hari. Minta link baru ke pasanganmu."
      : accept.error
        ? "Gagal bergabung. Coba lagi sebentar."
        : null;

  return (
    <div className="fade-in">
      <div
        className="rounded-[28px] p-6 text-white"
        style={{
          background:
            "linear-gradient(150deg,var(--color-forest-soft),var(--color-forest-deep))",
        }}
      >
        <HeartIcon className="h-8 w-8" weight="fill" />
        <h1 className="mt-3 text-2xl font-extrabold">Kamu diundang ke Haven</h1>
        <p className="mt-1 text-sm text-white/80">
          Masuk sebagai <b className="text-white">{name}</b>. Setelah bergabung,
          kalian berbagi keuangan rumah, agenda, menu, dan lainnya.
        </p>
      </div>
      {error && (
        <p className="mt-4 rounded-2xl bg-blush p-3 text-sm font-semibold text-terra">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={accept.isPending || accept.isSuccess}
        onClick={() =>
          accept.mutate(token, { onSuccess: () => router.replace("/") })
        }
        className="tap mt-5 w-full rounded-full bg-forest py-3.5 font-extrabold text-white disabled:opacity-60"
      >
        {accept.isPending || accept.isSuccess ? "Bergabung…" : "Gabung"}
      </button>
      <button
        type="button"
        onClick={() => router.replace("/")}
        className="tap mt-2 w-full rounded-full py-3 text-sm font-bold text-slate"
      >
        Nanti saja
      </button>
    </div>
  );
}
