/**
 * Two languages: English at the plain address (/shop) and Arabic under /ar (/ar/shop).
 * Wording is looked up by its English text (see store-i18n.ts and admin-i18n.ts), so a
 * missing translation shows English instead of a key.
 */
import { AR } from "./store-i18n";

export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function direction(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** The path without its language prefix: "/ar/shop" and "/en/shop" both give "/shop". */
export function stripLocale(path: string): string {
  return path.replace(/^\/(en|ar)(?=\/|$|\?|#)/, "") || "/";
}

/** The address of `path` in that language. */
export function localeHref(locale: Locale, path: string): string {
  if (locale === "en") return path;
  return path === "/" ? "/ar" : `/ar${path}`;
}

/** Canonical and hreflang links for a page. */
export function alternates(locale: Locale, path: string, origin = "") {
  const en = `${origin}${localeHref("en", path)}`;
  const ar = `${origin}${localeHref("ar", path)}`;
  return { canonical: locale === "ar" ? ar : en, languages: { en, ar, "x-default": en } };
}

export type Translate = (text: string, values?: Record<string, string | number>) => string;

export function translator(locale: Locale): Translate {
  return (text, values) => {
    const phrase = locale === "ar" ? (AR[text] ?? text) : text;
    if (!values) return phrase;
    return phrase.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
  };
}

/** Database text in the page's language; English when no Arabic was entered. */
export function pick<T extends string | null>(
  locale: Locale,
  en: T,
  ar: string | null,
): T | string {
  return locale === "ar" && ar ? ar : en;
}
