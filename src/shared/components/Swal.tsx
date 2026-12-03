"use client";

import { useEffect, useState, type ElementType } from "react";
import { createRoot } from "react-dom/client";
import {
  CheckCircleIcon,
  InfoIcon,
  QuestionIcon,
  WarningIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { t } from "@/shared/i18n";
import ActionButton from "./ActionButton";
import FormInput from "./FormInput";
import ModalBox from "./ModalBox";

/*
 * Promise-based alert and confirm dialog, callable from anywhere (hooks, event handlers):
 *
 *   if (await showAlert({ title: t("Sign out?"), icon: "warning", showCancelButton: true })) ...
 *
 * Resolves true for the confirm button (or when the timer runs out), false for cancel, Escape or a
 * tap outside.
 */

export interface SwalOptions {
  title?: string;
  /** Plain text; line breaks are kept. */
  text?: string;
  icon?: "success" | "error" | "warning" | "info" | "question";
  showConfirmButton?: boolean;
  showCancelButton?: boolean;
  confirmButtonText?: string;
  cancelButtonText?: string;
  /** Confirm is destructive (delete, sign out): shown in the danger colour. */
  danger?: boolean;
  /** Close by itself after this many ms (success toasts). */
  timer?: number;
  /** Confirm stays disabled until this exact text is typed. */
  verifyText?: string;
  onClose?: () => void;
  redirectUrl?: string;
}

const ICONS: Record<NonNullable<SwalOptions["icon"]>, [ElementType, string]> = {
  success: [CheckCircleIcon, "bg-mint text-forest"],
  error: [XCircleIcon, "bg-blush text-terra"],
  warning: [WarningIcon, "bg-butter text-gold-ink"],
  info: [InfoIcon, "bg-mist text-slate"],
  question: [QuestionIcon, "bg-mist text-slate"],
};

function Swal({
  onResolve,
  title,
  text,
  icon,
  showConfirmButton = true,
  showCancelButton = false,
  confirmButtonText = "OK",
  cancelButtonText = "Cancel",
  danger = false,
  timer,
  verifyText,
}: SwalOptions & { onResolve: (ok: boolean) => void }) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (!timer) return;
    const id = setTimeout(() => onResolve(true), timer);
    return () => clearTimeout(id);
  }, [timer, onResolve]);

  const [Icon, iconTone] = icon ? ICONS[icon] : [null, ""];
  const hasButtons = showConfirmButton || showCancelButton;

  return (
    <ModalBox
      isOpen
      onClose={() => onResolve(false)}
      maxWidth="sm"
      hideClose
      footer={
        hasButtons && (
          <>
            {showCancelButton && (
              <ActionButton
                variant="ghost"
                block
                onClick={() => onResolve(false)}
              >
                {t(cancelButtonText)}
              </ActionButton>
            )}
            {showConfirmButton && (
              <ActionButton
                variant={danger ? "danger" : "primary"}
                block
                disabled={!!verifyText && typed !== verifyText}
                onClick={() => onResolve(true)}
              >
                {t(confirmButtonText)}
              </ActionButton>
            )}
          </>
        )
      }
    >
      <div className="flex flex-col items-center gap-2 text-center">
        {Icon && (
          <span
            className={`grid h-12 w-12 place-items-center rounded-2xl ${iconTone}`}
          >
            <Icon size={26} aria-hidden />
          </span>
        )}
        {title && <h2 className="text-lg font-extrabold">{title}</h2>}
        {text && (
          <p className="whitespace-pre-line text-sm text-slate">{text}</p>
        )}
      </div>
      {verifyText && (
        <FormInput
          label={t('Type "{text}" to confirm', { text: verifyText })}
          value={typed}
          onChange={(v) => setTyped(String(v ?? ""))}
        />
      )}
    </ModalBox>
  );
}

export function showAlert(options: SwalOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    let done = false;
    root.render(
      <Swal
        {...options}
        onResolve={(ok) => {
          if (done) return;
          done = true;
          resolve(ok);
          // Unmount after this event finishes so ModalBox can restore focus and scroll.
          setTimeout(() => {
            root.unmount();
            container.remove();
            options.onClose?.();
            if (options.redirectUrl) window.location.href = options.redirectUrl;
          });
        }}
      />,
    );
  });
}
