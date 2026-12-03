"use client";
import Link from "next/link";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";
import { btn } from "@/shared/ui/kit";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Never render error.message: in production it is redacted, and in dev it may leak internals.
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-sm flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-blush text-terra">
        <WarningCircleIcon className="h-7 w-7" />
      </span>
      <h1 className="text-xl font-extrabold">{t("Something went wrong")}</h1>
      <p className="text-sm text-slate">
        {t("This part of Haven couldn't load. Your data is safe.")}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className={btn.primary}>
          {t("Try again")}
        </button>
        <Link href="/" className={btn.ghost}>
          {t("Back to Home")}
        </Link>
      </div>
      {error.digest && (
        <p className="mt-2 text-xs text-slate/70">
          {t("Reference")}: {error.digest}
        </p>
      )}
    </main>
  );
}
