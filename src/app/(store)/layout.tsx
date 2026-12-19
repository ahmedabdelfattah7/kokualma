import { AddedSheet } from "@/components/store/added-sheet";
import { BottomNav } from "@/components/store/bottom-nav";
import { JsonLd } from "@/components/store/json-ld";
import { KeyboardWatcher } from "@/components/store/keyboard-watcher";
import { PageFade } from "@/components/store/page-fade";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { TouchPress } from "@/components/store/touch-press";
import { getSiteUrl } from "@/lib/site";

export default function StoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only rounded-full bg-deep px-4 py-2 text-sm text-ivory focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50"
      >
        Skip to content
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
          sameAs: ["https://www.instagram.com/kuko_alma/", "https://www.tiktok.com/@kuko.alma"],
        }}
      />
    </div>
  );
}
