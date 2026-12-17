import type { Metadata } from "next";
import { fontArabic, fontDisplay, fontSans } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "KUKO ALMA — Luxury Extrait de Parfum",
    template: "%s | KUKO ALMA",
  },
  description:
    "Luxury extrait de parfum collection, where artistry meets intensity in every drop. Cash on delivery across Egypt.",
};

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
