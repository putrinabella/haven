"use client";
import Link from "next/link";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";
import { btn } from "@/shared/ui/kit";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-sm flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-mist text-slate">
        <MagnifyingGlassIcon className="h-7 w-7" />
      </span>
      <h1 className="text-xl font-extrabold">{t("Page not found")}</h1>
      <p className="text-sm text-slate">
        {t("This page doesn't exist or was moved.")}
      </p>
      <Link href="/" className={`${btn.primary} mt-2`}>
        {t("Back to Home")}
      </Link>
    </main>
  );
}
