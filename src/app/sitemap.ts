import type { MetadataRoute } from "next";
import { alternates, LOCALES } from "@/lib/i18n";
import { getSiteUrl } from "@/lib/site";
import { getCatalogue } from "@/server/storefront";

// Read from the live database on each request, never baked in at build.
export const dynamic = "force-dynamic";

const PAGES = [
  "",
  "/shop",
  "/shop/men",
  "/shop/women",
  "/shop/unisex",
  "/about",
  "/faq",
  "/contact",
  "/shipping",
  "/returns",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl();
  const { products } = await getCatalogue();
  const paths = [...PAGES, ...products.map((product) => `/product/${product.slug}`)];
  return paths.flatMap((path) => {
    const { languages } = alternates("en", path || "/", site);
    return LOCALES.map((locale) => ({
      url: languages[locale],
      alternates: { languages: { en: languages.en, ar: languages.ar } },
    }));
  });
}
