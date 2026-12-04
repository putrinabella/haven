"use client";
/* eslint-disable @next/next/no-img-element -- a tiny static SVG logo */
import { useEffect } from "react";
import { clearOfflineData } from "@/lib/query/offline";
import { clearQueryCache } from "@/lib/query/provider";
import { t } from "@/shared/i18n";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Signed out (or the session expired): nothing from the last account stays on this device.
  useEffect(() => {
    clearQueryCache();
    void clearOfflineData();
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-4 py-10">
      <div className="mb-6 flex flex-col items-center text-center">
        <img
          src="/icons/icon.svg"
          alt=""
          width={64}
          height={64}
          className="h-16 w-16 rounded-2xl shadow-sm"
        />
        <p className="mt-3 text-xl font-extrabold text-ink">Haven</p>
        <p className="text-sm text-slate">
          {t("Your shared home, money and memories.")}
        </p>
      </div>
      <div className="hv-card w-full max-w-sm p-6">{children}</div>
    </main>
  );
}
