"use client";

import { useT } from "@/components/store/locale";
import { useEffect, useRef, useState } from "react";
import { ProductCard } from "@/components/store/product-card";
import type { StoreProduct } from "@/db/queries/storefront";
import { searchAndSort, type ShopSort } from "@/lib/shop";

const field = "min-h-11 rounded-full border border-hairline bg-surface px-4 py-2 text-sm";

export function ShopGrid({ products }: { products: StoreProduct[] }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ShopSort>("featured");
  const shown = searchAndSort(products, query, sort);
  const searchField = useRef<HTMLInputElement>(null);
  // Cards 3 to 6 rise in once, on arrival. The first two (the LCP images) are never hidden,
  // and later searches or sorts do not replay it.
  const [intro] = useState(() => new Set(shown.slice(2, 6).map((product) => product.id)));

  // The phone bar's Search button arrives as /shop#search.
  useEffect(() => {
    if (window.location.hash === "#search") searchField.current?.focus();
  }, []);

  return (
    <>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <label>
          <span className="sr-only">{t("Search by name or inspiration")}</span>
          <input
            ref={searchField}
            id="shop-search"
            name="q"
            autoComplete="off"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={60}
            placeholder={t("Search name or inspiration")}
            className={`${field} w-64`}
          />
        </label>
        <label>
          <span className="sr-only">{t("Sort by")}</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as ShopSort)}
            className={field}
          >
            <option value="featured">{t("Featured")}</option>
            <option value="price-asc">{t("Price: low to high")}</option>
            <option value="price-desc">{t("Price: high to low")}</option>
            <option value="name">{t("Name")}</option>
          </select>
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="mt-10 text-center text-muted">{t("No fragrance matches your search.")}</p>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-14 lg:grid-cols-4">
          {shown.map((product, index) => (
            <li
              key={product.id}
              className={intro.has(product.id) ? "hero-rise" : undefined}
              style={
                intro.has(product.id) ? { animationDelay: `${(index - 2) * 70}ms` } : undefined
              }
            >
              <ProductCard product={product} headingLevel="h2" priority={index < 2} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
