"use client";
import { HouseIcon } from "@phosphor-icons/react";
import ActionButton from "@/shared/components/ActionButton";
import { IndicatorError } from "@/shared/components/IndicatorError";
import { t } from "@/shared/i18n";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Never render error.message: in production it is redacted, and in dev it may leak internals.
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-sm flex-col justify-center p-6">
      <IndicatorError
        title="Something went wrong"
        description="This part of Haven couldn't load. Your data is safe."
        onRetry={reset}
      >
        <ActionButton variant="ghost" to="/" icon={HouseIcon}>
          {t("Back to Home")}
        </ActionButton>
      </IndicatorError>
      {error.digest && (
        <p className="mt-3 text-center text-xs text-slate/70">
          {t("Reference")}: {error.digest}
        </p>
      )}
    </main>
  );
}
