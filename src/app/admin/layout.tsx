import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { fontVariables } from "../fonts";
import { LangSwitch } from "@/components/admin/toolbar";
import { requireAdmin } from "@/server/auth/page";
import "../globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const NAV = [
  ["/admin", "Overview"],
  ["/admin/orders", "Orders"],
  ["/admin/products", "Products"],
  ["/admin/categories", "Categories"],
  ["/admin/shipping", "Shipping"],
  ["/admin/coupons", "Coupons"],
  ["/admin/settings", "Settings"],
  ["/admin/audit", "Activity"],
] as const;

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#faf7f1" };

/** The dashboard has its own document: its language comes from the owner's cookie. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t, lang } = await requireAdmin();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body
        className={`${fontVariables} admin min-h-screen bg-canvas text-ink font-sans antialiased`}
      >
        <header className="border-b border-hairline bg-ivory print:hidden">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
            <p className="font-display text-lg tracking-[0.14em]" dir="ltr" translate="no">
              KUKO ALMA
            </p>
            <div className="flex items-center gap-3 text-sm">
              <Link href="/" className="underline">
                {t("View store")}
              </Link>
              <LangSwitch lang={lang} />
            </div>
          </div>
          <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2 text-sm">
            {NAV.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-canvas"
              >
                {t(label)}
              </Link>
            ))}
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-5xl space-y-6 px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
