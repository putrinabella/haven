"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError } from "@/shared/service/apiFetch";

const ToastContext = createContext<(message: string) => void>(() => {});

/** `const toast = useToast(); toast("Tersimpan")`: a short pill at the bottom, like the prototype. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((m: string) => {
    setMessage(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 2200);
  }, []);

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
        className={`pointer-events-none fixed left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-ivory shadow-lg transition-opacity md:bottom-8 ${message ? "opacity-100" : "opacity-0"}`}
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 100px)" }}
      >
        {message}
      </div>
    </ToastContext.Provider>
  );
}

/** What to tell the user about a failed write; null for errors that are not ours to explain. */
function failureMessage(reason: unknown): string | null {
  if (reason instanceof ApiError)
    return reason.status >= 500
      ? "Gagal menyimpan. Coba lagi sebentar lagi."
      : `Gagal: ${reason.message}`;
  if (
    reason instanceof TypeError &&
    /fetch|network|load failed/i.test(reason.message)
  )
    return "Tidak ada koneksi. Perubahan belum tersimpan.";
  return null;
}
