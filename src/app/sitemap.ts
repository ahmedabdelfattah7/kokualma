import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";
import { getCatalogue } from "@/server/storefront";

export const revalidate = false;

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
  return [...PAGES, ...products.map((product) => `/product/${product.slug}`)].map((path) => ({
    url: `${site}${path}`,
  }));
}
