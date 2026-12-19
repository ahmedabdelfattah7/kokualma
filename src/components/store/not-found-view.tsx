"use client";

import { Link, useT } from "@/components/store/locale";

export function NotFoundView() {
  const t = useT();
  return (
    <main
      id="main"
      className="flex min-h-[70vh] flex-col items-center justify-center bg-night px-5 text-center text-ivory"
    >
      <p className="text-xs tracking-[0.32em] text-gold uppercase" translate="no">
        KUKO ALMA
      </p>
      <h1 className="mt-4 text-4xl">{t("Page not found")}</h1>
      <p className="mt-3 text-ivory/70">
        {t("The page you were looking for has moved or does not exist.")}
      </p>
      <Link
        href="/shop"
        className="mt-8 rounded-full bg-ivory px-8 py-3 text-xs font-semibold tracking-[0.16em] text-ink uppercase"
      >
        {t("Shop all fragrances")}
      </Link>
    </main>
  );
}
