"use client";
import { useState } from "react";
import { ACCENTS } from "@/shared/theme/look";

// Replaces the root layout when it fails, so the app's CSS, fonts and language are not available:
// plain inline styles in the app's colours, and both languages.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // The theme colour chosen in the app (saved on this device); Haven green when there is none.
  const [accent] = useState(() => {
    try {
      const key = JSON.parse(localStorage.getItem("haven-look") ?? "{}").accentTheme;
      return ACCENTS.find((a) => a.key === key)?.color ?? "#3f6b47";
    } catch {
      return "#3f6b47";
    }
  });
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#faf9f4", color: "#1e2420", fontFamily: "ui-rounded, system-ui, sans-serif" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div>
            <h1 style={{ fontSize: 20, margin: "0 0 4px" }}>Something went wrong</h1>
            <p style={{ margin: "0 0 16px", opacity: 0.7, fontSize: 14 }}>Terjadi kesalahan. Your data is safe.</p>
            <button
              type="button"
              onClick={reset}
              style={{ background: accent, color: "#fff", border: 0, borderRadius: 999, padding: "10px 18px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}
            >
              Try again · Coba lagi
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
