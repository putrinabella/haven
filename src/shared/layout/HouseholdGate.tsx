"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { HouseIcon } from "@phosphor-icons/react";
import { useHouseholds } from "@/shared/hooks/use-session";
import { api } from "@/shared/service/api";
import { ApiError } from "@/shared/service/apiFetch";

/**
 * Every feature needs a household. A new account sees a one-step setup here: name the household,
 * and starter categories, a cash account and budget pockets are created for it.
 */
export function HouseholdGate({ children }: { children: ReactNode }) {
  const { data, isLoading, isError, refetch } = useHouseholds();
  if (isLoading) return <ShellSkeleton />;
  if (isError)
    return (
      <div className="hv-card mt-6 p-6 text-center">
        <p className="font-bold">Data rumah tangga gagal dimuat.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="tap mt-3 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white"
        >
          Coba lagi
        </button>
      </div>
    );
  if (!data?.length) return <CreateHousehold />;
  return <>{children}</>;
}

function CreateHousehold() {
  const qc = useQueryClient();
  const [name, setName] = useState("Rumah Kita");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const h = await api.send<{ id: string }>("POST", "/households", { name });
      await api.send("PUT", "/households/active", { householdId: h.id });
      await api.send("POST", "/onboarding/defaults", {
        language: "id",
        currency: "IDR",
      });
      await qc.invalidateQueries();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal membuat rumah tangga. Coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="fade-in mx-auto mt-6 max-w-md">
      <div
        className="rounded-[28px] p-6 text-white"
        style={{ background: "linear-gradient(150deg,#4A7A52,#2F5237)" }}
      >
        <HouseIcon className="h-8 w-8" />
        <h2 className="mt-3 text-2xl font-extrabold">
          Selamat datang di Haven
        </h2>
        <p className="mt-1 text-sm text-white/80">
          Buat rumah tangga dulu. Nanti kamu bisa undang pasangan dari
          Pengaturan.
        </p>
      </div>
      <label htmlFor="household-name" className="mt-5 block text-sm font-bold">
        Nama rumah tangga
      </label>
      <input
        id="household-name"
        required
        maxLength={80}
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mt-1.5 w-full rounded-2xl border border-line bg-surf px-4 py-3 outline-none focus:border-forest"
      />
      {error && (
        <p className="mt-2 text-sm font-semibold text-terra">{error}</p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="tap mt-4 w-full rounded-full bg-forest py-3.5 font-extrabold text-white disabled:opacity-60"
      >
        {busy ? "Menyiapkan…" : "Mulai"}
      </button>
      <p className="mt-3 text-center text-xs text-slate">
        Kategori keuangan, akun tunai dan pocket budget awal dibuat otomatis.
      </p>
    </form>
  );
}

export function ShellSkeleton() {
  return (
    <div className="mt-2 space-y-3" aria-busy="true" aria-label="Memuat">
      <div className="h-44 animate-pulse rounded-[28px] bg-sage/40" />
      <div className="grid grid-cols-4 gap-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-square animate-pulse rounded-[20px] bg-line/70"
          />
        ))}
      </div>
      <div className="h-20 animate-pulse rounded-[24px] bg-line/60" />
      <div className="h-20 animate-pulse rounded-[24px] bg-line/60" />
    </div>
  );
}
