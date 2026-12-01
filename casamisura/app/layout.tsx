import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const body = Outfit({
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CasaMisura — la casa giusta per tutto il nucleo",
  description:
    "Cerchi casa da single o in famiglia? Incrocia lavoro, scuola, stanza o paese e trova l'immobile che sta bene a tutti — partner incluso, non come optional.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${body.variable}`}>
      <body className={`${body.className} atmosphere antialiased`}>{children}</body>
    </html>
  );
}
