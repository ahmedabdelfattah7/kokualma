"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useMemo, type ComponentProps } from "react";
import { localeHref, stripLocale, translator, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => useContext(LocaleContext);

export function useT() {
  const locale = useLocale();
  return useMemo(() => translator(locale), [locale]);
}

/** A link that stays in the visitor's language. */
export function Link({
  href,
  ...props
}: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={localeHref(useLocale(), href)} {...props} />;
}

export function useLocaleRouter() {
  const router = useRouter();
  const locale = useLocale();
  return useMemo(
    () => ({ push: (path: string) => router.push(localeHref(locale, path)) }),
    [router, locale],
  );
}

/** The current path without its language prefix (the same for /shop and /ar/shop). */
export function useStorePath() {
  return stripLocale(usePathname());
}
