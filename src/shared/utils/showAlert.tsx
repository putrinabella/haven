"use client";

import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import Swal, { type AlertProps } from "@/shared/components/Swal";
import type { DaisyColor } from "./color";

/*
 * SweetAlert-style dialogs you can await from anywhere (event handlers, hooks):
 *
 *   if (await showAlert({ title: t("Sign out?"), icon: "warning", showCancelButton: true })) ...
 *   const name = await showAlert({ title: t("Rename"), input: "text", showCancelButton: true });
 *
 * Resolves true for the confirm button (or when the timer runs out), false for cancel, Escape or a
 * tap outside, and the typed text for `input: "text"`. It follows the app's style pack.
 */

export type AlertResult = boolean | string;

export interface AlertOptions {
  title?: string;
  /** Plain text; line breaks are kept. */
  text?: string;
  /**
   * Rich content under the text (links, lists, a small form). Use this instead of an HTML string:
   * React escapes it, so text from the API can never inject markup.
   */
  content?: ReactNode;
  /** Small print under everything. */
  footer?: string;
  icon?: "success" | "error" | "warning" | "info" | "question";
  position?:
    | "top"
    | "top-start"
    | "top-end"
    | "center"
    | "center-start"
    | "center-end"
    | "bottom"
    | "bottom-start"
    | "bottom-end";
  /** Default true. */
  showConfirmButton?: boolean;
  showCancelButton?: boolean;
  confirmButtonText?: string;
  cancelButtonText?: string;
  /** "error" for destructive actions (delete, sign out). */
  confirmButtonColor?: DaisyColor;
  cancelButtonColor?: DaisyColor;
  /** Close by itself (as confirmed) after this many ms. */
  timer?: number;
  timerProgressBar?: boolean;
  reverseButtons?: boolean;
  /** A tap on the dimmed background cancels; default true unless the user has to type something. */
  allowOutsideClick?: boolean;
  redirectUrl?: string;
  onClose?: () => void;
  /** Confirm stays disabled until this exact text is typed. */
  verifyText?: string;

  input?: "text";
  inputPlaceholder?: string;
  /** Return an error message to keep the dialog open. */
  inputValidator?: (value: string) => string | void;

  /** A third button: downloads this file ... */
  extraButtonPath?: string;
  extraButtonText?: string;
  /** ... or runs this (the dialog stays open). */
  extraButtonOnClick?: () => void;
  extraButtonColor?: DaisyColor;

  /** A code or link shown with a Copy button. */
  copyableText?: string;
  copyLabel?: string;
}

export function showAlert(options: AlertOptions): Promise<AlertResult> {
  return new Promise((resolve) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root: Root = createRoot(container);

    const props: AlertProps = {
      ...options,
      onResolve: (result) => {
        resolve(result);
        // Unmount after this event so focus and page scroll are restored first.
        setTimeout(() => {
          root.unmount();
          container.remove();
          options.onClose?.();
          if (options.redirectUrl) window.location.href = options.redirectUrl;
        });
      },
    };

    root.render(<Swal {...props} />);
  });
}

/** Shorthand for "are you sure?": resolves true only when confirmed. */
export const confirmAlert = async (
  options: Omit<AlertOptions, "showCancelButton" | "input">,
) =>
  (await showAlert({
    icon: "warning",
    showCancelButton: true,
    ...options,
  })) === true;
