import type { Metadata } from "next";
import { fontDisplay, fontSans } from "./fonts";
import "./globals.css";

export const metadata: Metadata = { title: "Page not found | KUKO ALMA" };

/** For addresses outside the store and the dashboard (e.g. a stranger opening /admin). */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body
        className={`${fontDisplay.variable} ${fontSans.variable} flex min-h-screen flex-col items-center justify-center bg-night px-5 text-center text-ivory`}
      >
        <h1 className="text-4xl">Page not found</h1>
        {/* A full load on purpose: this page sits outside the store. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="mt-6 underline">
          KUKO ALMA
        </a>
      </body>
    </html>
  );
}
