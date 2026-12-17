/** Pure storefront display helpers shared by components, queries and tests. */

export interface SeasonSuitability {
  spring: number;
  summer: number;
  autumn: number;
  winter: number;
}

export const SEASONS = [
  { key: "spring", label: "Spring" },
  { key: "summer", label: "Summer" },
  { key: "autumn", label: "Autumn" },
  { key: "winter", label: "Winter" },
] as const;

/** Parses the DB's season_json defensively; malformed data hides the section instead of crashing. */
export function parseSeasonJson(json: string | null): SeasonSuitability | null {
  if (!json) return null;
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const keys: (keyof SeasonSuitability)[] = ["spring", "summer", "autumn", "winter"];
  const result = {} as SeasonSuitability;
  for (const key of keys) {
    const percent = record[key];
    if (typeof percent !== "number" || !Number.isFinite(percent) || percent < 0 || percent > 100) {
      return null;
    }
    result[key] = percent;
  }
  return result;
}

export function effectivePrice(product: { price: number; salePrice: number | null }): number {
  return product.salePrice ?? product.price;
}

export function isSoldOut(product: { stock: number }): boolean {
  return product.stock <= 0;
}

/** Primary image first, then gallery order. */
export function sortProductImages<T extends { isPrimary: boolean; sortOrder: number }>(
  images: T[],
): T[] {
  return [...images].sort(
    (a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder,
  );
}

/** Shortens a product description for meta descriptions without cutting mid-word. */
export function metaDescription(text: string, maxLength = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:!?-]+$/, "")}…`;
}
