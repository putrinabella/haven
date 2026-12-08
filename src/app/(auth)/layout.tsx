"use client";
import { useEffect } from "react";
import { clearOfflineData } from "@/lib/query/offline";
import { clearQueryCache } from "@/lib/query/provider";
import { t } from "@/shared/i18n";
import { Logo } from "@/shared/layout/Logo";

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
        <Logo className="h-16 w-16" markClassName="h-10 w-10" />
        <p className="mt-3 text-xl font-extrabold text-ink">Haven</p>
        <p className="text-sm text-slate">
          {t("Your shared home, money and memories.")}
        </p>
      </div>
      <div className="hv-card w-full max-w-sm p-6">{children}</div>
    </main>
  );
}
