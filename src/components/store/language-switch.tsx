"use client";

import { useLocale, useStorePath } from "@/components/store/locale";
import { localeHref, type Locale } from "@/lib/i18n";

const OPTIONS: { locale: Locale; short: string; name: string }[] = [
  { locale: "en", short: "EN", name: "English" },
  { locale: "ar", short: "عربي", name: "العربية" },
];

/**
 * Small two-part pill. Plain links (a full page load) so the page direction changes
 * cleanly, and so search engines can follow them.
 */
export function LanguageSwitch() {
  const current = useLocale();
  const path = useStorePath();
  return (
    <div
      role="group"
      aria-label="Language / اللغة"
      dir="ltr"
      className="inline-flex items-center rounded-full border border-hairline bg-surface p-0.5"
    >
      {OPTIONS.map((option) => (
        <a
          key={option.locale}
          href={localeHref(option.locale, path)}
          hrefLang={option.locale}
          lang={option.locale}
          aria-label={option.name}
          aria-current={option.locale === current ? "true" : undefined}
          className="inline-flex h-8 min-w-9 items-center justify-center rounded-full px-2.5 text-[0.6875rem] leading-none font-semibold text-muted transition-colors duration-200 hover:text-ink aria-current:bg-ink aria-current:text-ivory"
        >
          {option.short}
        </a>
      ))}
    </div>
  );
}
