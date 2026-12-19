import { unstable_cache } from "next/cache";
import { cache } from "react";
import { getDb } from "@/db";
import { loadCatalogueFromDb, type StoreProduct } from "@/db/queries/storefront";
import { pick, type Locale } from "@/lib/i18n";

/**
 * Cached catalogue snapshot shared by every storefront page.
 *
 * The data function is cached indefinitely in the OpenNext incremental cache and tagged
 * `products`; admin changes (and the Phase 0 prototype endpoint) call `revalidateTag`.
 * Pages themselves are static/ISR (see each page's segment config), so a cache hit never
 * runs D1 queries or React rendering in the Worker.
 */
export const CATALOGUE_CACHE_TAG = "products";

export interface CatalogueSnapshot {
  cachedAt: number;
  products: StoreProduct[];
}

async function loadCatalogue(): Promise<CatalogueSnapshot> {
  const db = await getDb();
  const products = await loadCatalogueFromDb(db);
  return { cachedAt: Date.now(), products };
}

export const getCachedCatalogue = unstable_cache(loadCatalogue, ["storefront-catalogue-v3"], {
  tags: [CATALOGUE_CACHE_TAG],
  revalidate: false,
});

/** Request-level dedupe on top of the cross-request data cache. */
export const getCatalogue = cache(getCachedCatalogue);

/** The catalogue with every text in the page's language (English where no Arabic). */
export function localizeProducts(products: StoreProduct[], locale: Locale): StoreProduct[] {
  return products.map((product) => {
    const name = pick(locale, product.name, product.nameAr);
    return {
      ...product,
      name,
      inspiredBy: pick(locale, product.inspiredBy, product.inspiredByAr),
      description: pick(locale, product.description, product.descriptionAr),
      notesTop: pick(locale, product.notesTop, product.notesTopAr),
      notesHeart: pick(locale, product.notesHeart, product.notesHeartAr),
      notesBase: pick(locale, product.notesBase, product.notesBaseAr),
      category: {
        ...product.category,
        name: pick(locale, product.category.name, product.category.nameAr),
      },
      images: product.images.map((image) => ({
        ...image,
        alt: locale === "ar" && product.nameAr ? `عطر ${name} إكستريه دو بارفان` : image.alt,
      })),
      searchText: [product.name, product.nameAr, product.inspiredBy, product.inspiredByAr]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export function relatedProducts(
  products: StoreProduct[],
  product: StoreProduct,
  limit = 4,
): StoreProduct[] {
  return products
    .filter((item) => item.category.slug === product.category.slug && item.id !== product.id)
    .slice(0, limit);
}
