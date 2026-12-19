import { notFound } from "next/navigation";
import { isLocale, translator } from "@/lib/i18n";

export type LocaleParams = { params: Promise<{ locale: string }> };

/** The page's language and its translator, for Server Components. */
export async function pageLocale(params: Promise<{ locale: string }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { locale, t: translator(locale) };
}
