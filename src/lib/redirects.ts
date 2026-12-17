/**
 * Permanent redirects from the old WordPress query-string URLs (plan Phase 6).
 * Used by next.config.ts, so this file must stay free of path aliases.
 */
const query = (key: string, value: string) => [{ type: "query" as const, key, value }];

export const OLD_URL_REDIRECTS = [
  { source: "/", has: query("product", "(?<slug>[a-z0-9-]+)"), destination: "/product/:slug" },
  { source: "/", has: query("product_cat", "men-fragrances"), destination: "/shop/men" },
  { source: "/", has: query("product_cat", "women-fragrances"), destination: "/shop/women" },
  { source: "/", has: query("product_cat", "unisex-fragrances-2"), destination: "/shop/unisex" },
  { source: "/", has: query("page_id", "18"), destination: "/cart" },
  { source: "/", has: query("page_id", "117"), destination: "/contact" },
  { source: "/", has: query("page_id", "363"), destination: "/shipping" },
  { source: "/", has: query("page_id", "486"), destination: "/returns" },
].map((rule) => ({ ...rule, permanent: true }));
