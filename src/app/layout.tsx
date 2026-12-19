import type { Metadata, Viewport } from "next";
import { fontArabic, fontDisplay, fontSans } from "./fonts";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "KUKO ALMA — Luxury Extrait de Parfum",
    template: "%s | KUKO ALMA",
  },
  description:
    "Luxury extrait de parfum collection, where artistry meets intensity in every drop. Cash on delivery across Egypt.",
  openGraph: {
    siteName: "KUKO ALMA",
    locale: "en_EG",
    type: "website",
  },
};

// `cover` lets the phone bars use the safe-area insets (iPhone home indicator).
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#faf7f1" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr">
      <body
        className={`${fontDisplay.variable} ${fontSans.variable} ${fontArabic.variable} bg-canvas text-ink font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
