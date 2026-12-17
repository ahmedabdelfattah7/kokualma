import { asc, eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { formatEGP } from "@/lib/money";

// Phase 0 prototype page: reads D1 through a cached data function so we can verify
// cache hits, cache misses and on-demand revalidation on Cloudflare.
export const dynamic = "force-dynamic";

const getCachedCatalogue = unstable_cache(
  async () => {
    const db = await getDb();
    const items = await db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        inspiredBy: products.inspiredBy,
        price: products.price,
        salePrice: products.salePrice,
        stock: products.stock,
      })
      .from(products)
      .where(eq(products.isActive, true))
      .orderBy(asc(products.sortOrder), asc(products.name));
    return { cachedAt: Date.now(), items };
  },
  ["storefront-catalogue-v1"],
  { tags: ["products"], revalidate: false },
);

export default async function HomePage() {
  const { cachedAt, items } = await getCachedCatalogue();

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 sm:py-20">
      <header className="border-b border-hairline pb-10 text-center">
        <p className="text-xs tracking-[0.32em] text-gold-ink uppercase">KUKO ALMA</p>
        <h1 className="mt-5 text-4xl leading-tight sm:text-6xl">
          Luxury Extrait de Parfum Collection
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-muted">
          Where artistry meets intensity in every drop.
        </p>
      </header>

      <section aria-labelledby="catalogue-heading" className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="catalogue-heading" className="text-2xl">
            Phase 0 prototype catalogue
          </h2>
          <p className="text-xs text-muted">
            Cached at {new Date(cachedAt).toISOString()} · {items.length} product
            {items.length === 1 ? "" : "s"}
          </p>
        </div>

        {items.length === 0 ? (
          <p className="mt-6 rounded-lg border border-hairline bg-surface p-6 text-sm text-muted">
            No products yet. Run the local migrations and seed, then reload.
          </p>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {items.map((item) => {
              const effectivePrice = item.salePrice ?? item.price;
              const soldOut = item.stock <= 0;
              return (
                <li
                  key={item.id}
                  className="rounded-lg border border-hairline bg-surface p-4 sm:p-5"
                >
                  <p className="font-display text-xl">{item.name}</p>
                  {item.inspiredBy ? (
                    <p className="mt-1 text-sm text-muted">Inspired by {item.inspiredBy}</p>
                  ) : null}
                  <p className="mt-3 flex flex-wrap items-baseline gap-2">
                    <span className="font-medium">{formatEGP(effectivePrice)}</span>
                    {item.salePrice != null ? (
                      <s className="text-sm text-muted">{formatEGP(item.price)}</s>
                    ) : null}
                  </p>
                  {soldOut ? (
                    <p className="mt-2 text-xs tracking-wide text-muted uppercase">Sold out</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
