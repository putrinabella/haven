"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";

/** Copies `text` and says "Copied" for a moment; if the clipboard is blocked it says so instead. */
export function CopyButton({
  text,
  label = "Copy",
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const id = setTimeout(() => setState("idle"), 1800);
    return () => clearTimeout(id);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={`tap inline-flex flex-none items-center gap-1 rounded-full bg-forest px-3 py-1.5 text-xs font-bold text-white ${className}`}
    >
      {state === "copied" ? (
        <CheckIcon size={14} weight="bold" aria-hidden />
      ) : (
        <CopyIcon size={14} weight="bold" aria-hidden />
      )}
      {state === "copied"
        ? t("Copied")
        : state === "failed"
          ? t("Copy by hand")
          : t(label)}
    </button>
  );
}
