import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { fontVariables } from "../fonts";
import { AddedSheet } from "@/components/store/added-sheet";
import { BottomNav } from "@/components/store/bottom-nav";
import { JsonLd } from "@/components/store/json-ld";
import { KeyboardWatcher } from "@/components/store/keyboard-watcher";
import { LocaleProvider } from "@/components/store/locale";
import { PageFade } from "@/components/store/page-fade";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { TouchPress } from "@/components/store/touch-press";
import { direction, isLocale, translator } from "@/lib/i18n";
import { getSiteUrl } from "@/lib/site";
import "../globals.css";

type Params = { params: Promise<{ locale: string }> };

// Nothing is prerendered at build: the build only sees the developer machine's database.
// Each page is rendered on its first visit from the environment's own database, then cached.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = translator(locale);
  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: t("KUKO ALMA — Luxury Extrait de Parfum"),
      template: "%s | KUKO ALMA",
    },
    description: t(
      "Luxury extrait de parfum collection, where artistry meets intensity in every drop. Cash on delivery across Egypt.",
    ),
    openGraph: {
      siteName: "KUKO ALMA",
      locale: locale === "ar" ? "ar_EG" : "en_EG",
      type: "website",
    },
  };
}

// `cover` lets the phone bars use the safe-area insets (iPhone home indicator).
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#faf7f1" };

export default async function StoreLayout({
  children,
  params,
}: Params & { children: React.ReactNode }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = translator(locale);
  return (
    <html lang={locale} dir={direction(locale)}>
      <body className={`${fontVariables} bg-canvas text-ink font-sans antialiased`}>
        <LocaleProvider locale={locale}>
          <div className="flex min-h-screen flex-col">
            <a
              href="#main"
              className="sr-only rounded-full bg-deep px-4 py-2 text-sm text-ivory focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50"
            >
              {t("Skip to content")}
            </a>
            <TouchPress />
            <SiteHeader />
            <PageFade>{children}</PageFade>
            <SiteFooter />
            <BottomNav />
            <AddedSheet />
            <KeyboardWatcher />
            <JsonLd
              data={{
                "@context": "https://schema.org",
                "@type": "Organization",
                name: "KUKO ALMA",
                url: getSiteUrl(),
                logo: `${getSiteUrl()}/brand/logo.png`,
                sameAs: [
                  "https://www.instagram.com/kuko_alma/",
                  "https://www.tiktok.com/@kuko.alma",
                ],
              }}
            />
          </div>
        </LocaleProvider>
      </body>
    </html>
  );
}
