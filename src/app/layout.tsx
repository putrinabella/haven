import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Nunito } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { QueryProvider } from "@/lib/query/provider";
import { ToastProvider } from "@/shared/layout/Toast";
import { ServiceWorkerRegistrar } from "@/shared/pwa/ServiceWorkerRegistrar";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: { default: "Haven", template: "%s · Haven" },
  description:
    "Rumah tangga berdua: keuangan, siklus, makanan, beauty dan agenda dalam satu tempat.",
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
    // The prototype is a light design; dark mode comes later with the theme setting.
    <html
      lang="id"
      data-theme="light"
      className={`${nunito.variable} h-full antialiased`}
    >
      <body className="haven-bg min-h-full">
        <NuqsAdapter>
          <QueryProvider>
            <ToastProvider>{children}</ToastProvider>
          </QueryProvider>
        </NuqsAdapter>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
