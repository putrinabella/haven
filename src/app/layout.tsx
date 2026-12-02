import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter, Nunito, Space_Grotesk } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { QueryProvider } from "@/lib/query/provider";
import { LanguageProvider } from "@/shared/i18n/LanguageProvider";
import { ToastProvider } from "@/shared/layout/Toast";
import { ServiceWorkerRegistrar } from "@/shared/pwa/ServiceWorkerRegistrar";
import { LOOK_SCRIPT } from "@/shared/theme/look";
import "./globals.css";
import "./themes.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});
// Only the Brutal and Swiss style packs use these, so they are not preloaded.
const grotesk = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
  preload: false,
});
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Haven", template: "%s · Haven" },
  description:
    "A home for two: money, cycle, food, beauty and plans in one place.",
  applicationName: "Haven",
  appleWebApp: { capable: true, title: "Haven", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#FAF9F4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    // LOOK_SCRIPT swaps these defaults for the saved look before paint (src/shared/theme).
    <html
      lang="en"
      data-theme="light"
      data-mode="light"
      data-accent="sage"
      data-style="minimal"
      className={`${nunito.variable} ${grotesk.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      </head>
      <body className="haven-bg min-h-full">
        <NuqsAdapter>
          <QueryProvider>
            <LanguageProvider>
              <ToastProvider>{children}</ToastProvider>
            </LanguageProvider>
          </QueryProvider>
        </NuqsAdapter>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
