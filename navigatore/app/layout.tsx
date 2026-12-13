import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Navigatore vocale",
  description: "Guida in tempo reale a piedi e sui mezzi: gira, sali, scendi.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Navigatore" },
};

export const viewport: Viewport = {
  themeColor: "#071018",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <head>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </head>
      <body className="min-h-dvh overflow-hidden antialiased">{children}</body>
    </html>
  );
}
