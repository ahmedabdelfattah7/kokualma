"use client";

import { Link, useT } from "@/components/store/locale";
import { ImageHero, type ImageHeroSources } from "@/components/store/image-hero";
import { ShopGrid } from "@/components/store/shop-grid";
import { VideoHero, type HeroVideo } from "@/components/store/video-hero";
import { SHOP_CATEGORIES } from "@/lib/shop";
import type { StoreProduct } from "@/db/queries/storefront";

/** Shared grid for /shop and /shop/[category]. Search and sort run in the browser. */
export function ShopView({
  title,
  active,
  products,
  hero,
  image,
}: {
  title: string;
  active: string | null;
  products: StoreProduct[];
  hero?: HeroVideo;
  image?: ImageHeroSources;
}) {
  const t = useT();
  const tabs = [
    { href: "/shop", label: "All", current: active === null },
    ...SHOP_CATEGORIES.map((category) => ({
      href: `/shop/${category.slug}`,
      label: category.label,
      current: active === category.slug,
    })),
  ];

  return (
    <main id="main">
      {hero ? <VideoHero key={hero.name} video={hero} title={title} /> : null}
      {image ? <ImageHero image={image} title={title} /> : null}
      <div className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16">
        {hero || image ? null : <h1 className="mb-8 text-center text-4xl sm:text-5xl">{title}</h1>}
        <nav aria-label={t("Categories")} className="flex flex-wrap justify-center gap-2">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.current ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-full border border-hairline px-5 py-2 text-xs font-semibold tracking-[0.16em] uppercase transition-colors duration-200 hover:border-gold aria-[current=page]:border-brand aria-[current=page]:bg-brand aria-[current=page]:text-ivory"
            >
              {t(tab.label)}
            </Link>
          ))}
        </nav>
        <ShopGrid products={products} />
      </div>
    </main>
  );
}
