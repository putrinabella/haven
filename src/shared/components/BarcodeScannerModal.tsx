"use client";

import { t } from "@/shared/i18n";
import { useEffect, useRef, type ReactNode } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Barcode, X } from "@phosphor-icons/react";

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
  title?: string;
  /**
   * Keep scanning after each code (a haul): the camera stays on and `children` (what was scanned so
   * far) shows under it. The same code read again within a moment counts once.
   */
  continuous?: boolean;
  children?: ReactNode;
  /** Continuous mode: the button that ends scanning (e.g. "Review 3 items"). */
  doneLabel?: string;
}

/** How long the same code in view counts as one scan (continuous mode). */
const REPEAT_MS = 2500;

export default function BarcodeScannerModal({
  isOpen,
  onClose,
  onScanSuccess,
  title = "Scan Barcode",
  continuous = false,
  children,
  doneLabel = "Done",
}: BarcodeScannerModalProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerId = "reusable-barcode-reader";
  // Latest callbacks, read when a code is found: the camera starts once per opening, not on every
  // re-render of the parent (which passes new inline functions each time).
  const onScanRef = useRef(onScanSuccess);
  const onCloseRef = useRef(onClose);
  const continuousRef = useRef(continuous);
  const lastRef = useRef({ code: "", at: 0 });
  useEffect(() => {
    onScanRef.current = onScanSuccess;
    onCloseRef.current = onClose;
    continuousRef.current = continuous;
  });

  useEffect(() => {
    if (!isOpen) return;
    lastRef.current = { code: "", at: 0 };

    // Beri sedikit jeda agar elemen div #scannerId siap di DOM
    const timer = setTimeout(async () => {
      const html5QrCode = new Html5Qrcode(scannerId);
      scannerRef.current = html5QrCode;

      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 150 },
          },
          async (decodedText) => {
            if (continuousRef.current) {
              // The camera reads a code many times a second while it is in view: count it once.
              const now = Date.now();
              const last = lastRef.current;
              if (last.code === decodedText && now - last.at < REPEAT_MS) {
                last.at = now;
                return;
              }
              lastRef.current = { code: decodedText, at: now };
              navigator.vibrate?.(40);
              onScanRef.current(decodedText);
              return;
            }
            // Matikan scanner sebelum mengembalikan data
            if (scannerRef.current?.isScanning) {
              await scannerRef.current.stop();
            }
            onScanRef.current(decodedText);
            onCloseRef.current();
          },
          () => {}, // Frame error diabaikan
        );
      } catch (err) {
        console.error("Gagal membuka kamera:", err);
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current
          .stop()
          .catch((err) => console.error("Gagal menghentikan scanner:", err));
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-base-100 p-4 rounded-2xl max-w-md w-full flex flex-col gap-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Barcode size={22} /> {t(title)}
          </h3>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label={t("Close")}
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="w-full bg-base-300 rounded-xl overflow-hidden min-h-62.5 flex items-center justify-center">
          <div id={scannerId} className="w-full"></div>
        </div>

        <p className="text-xs text-center text-base-content/60">
          {t(
            continuous
              ? "Scan each item. Scan one again to count another."
              : "Point the camera at the barcode on the box or bottle.",
          )}
        </p>
        {continuous && (
          <>
            {children && (
              <div className="max-h-48 overflow-y-auto">{children}</div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="tap w-full rounded-full bg-forest px-4 py-3 text-sm font-bold text-white"
            >
              {t(doneLabel)}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
