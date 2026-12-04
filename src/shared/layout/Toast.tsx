"use client";
import { t } from "@/shared/i18n";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError, isOfflineError } from "@/shared/service/apiFetch";

export interface ToastAction {
  label: string;
  onClick: () => void;
}
type Show = (message: string, action?: ToastAction) => void;
const ToastContext = createContext<Show>(() => {});

/** `const toast = useToast(); toast("Saved")`: a short pill at the bottom, like the prototype. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{
    message: string;
    action?: ToastAction;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback<Show>((message, action) => {
    setToast({ message, action });
    clearTimeout(timer.current);
    // Long enough to reach the button when there is one ("Deleted · Undo").
    timer.current = setTimeout(() => setToast(null), action ? 5000 : 2200);
  }, []);
  const message = toast?.message;

  // One-tap actions (mark paid, done, restock...) are fire-and-forget, so a failed request would
  // otherwise vanish while the tap looked successful. Forms catch their own errors, so only
  // these unhandled ones reach here.
  useEffect(() => {
    const onRejection = (e: PromiseRejectionEvent) => {
      const m = failureMessage(e.reason);
      if (!m) return;
      e.preventDefault();
      show(m);
    };
    window.addEventListener("unhandledrejection", onRejection);
    return () => window.removeEventListener("unhandledrejection", onRejection);
  }, [show]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className={`fixed left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink py-2.5 pr-2.5 pl-4 text-sm font-semibold whitespace-nowrap text-ivory shadow-lg transition-opacity md:bottom-8 ${message ? "opacity-100" : "pointer-events-none opacity-0"} ${toast?.action ? "" : "pr-4"}`}
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 100px)" }}
      >
        {message && t(message)}
        {toast?.action && (
          <button
            type="button"
            onClick={() => {
              toast.action!.onClick();
              setToast(null);
            }}
            className="tap rounded-full bg-ivory/15 px-3 py-1 text-sm font-extrabold text-ivory"
          >
            {t(toast.action.label)}
          </button>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/** What to tell the user about a failed write; null for errors that are not ours to explain. */
function failureMessage(reason: unknown): string | null {
  if (isOfflineError(reason)) return (reason as ApiError).message;
  if (reason instanceof ApiError)
    return reason.status >= 500
      ? t("Couldn't save. Try again in a moment.")
      : t("Failed: {reason}", { reason: reason.message });
  if (
    reason instanceof TypeError &&
    /fetch|network|load failed/i.test(reason.message)
  )
    return t("No connection. Changes not saved yet.");
  return null;
}
