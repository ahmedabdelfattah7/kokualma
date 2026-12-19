import { effectivePrice } from "./storefront";

export type ShopSort = "featured" | "price-asc" | "price-desc" | "name";

export function searchAndSort<
  T extends {
    name: string;
    inspiredBy: string;
    searchText?: string;
    price: number;
    salePrice: number | null;
  },
>(products: T[], query: string, sort: ShopSort): T[] {
  const needle = query.trim().toLowerCase();
  const found = products.filter((product) =>
    (product.searchText ?? `${product.name} ${product.inspiredBy}`).toLowerCase().includes(needle),
  );
  if (sort === "name") return found.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "featured") return found;
  const direction = sort === "price-asc" ? 1 : -1;
  return found.sort((a, b) => direction * (effectivePrice(a) - effectivePrice(b)));
}

export const SHOP_CATEGORIES = [
  { slug: "men", label: "Men" },
  { slug: "women", label: "Women" },
  { slug: "unisex", label: "Unisex" },
];
