/**
 * Browser cart. Only product IDs and quantities are stored; names and prices always come
 * from the server.
 */
import { MAX_DISTINCT_LINES, MAX_QTY_PER_PRODUCT } from "@/lib/schemas/checkout";

export interface CartItem {
  productId: string;
  quantity: number;
}

const clamp = (quantity: number) =>
  Math.min(Math.max(Math.trunc(quantity), 1), MAX_QTY_PER_PRODUCT);

export function parseCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const items: CartItem[] = [];
    for (const entry of value as Partial<CartItem>[]) {
      if (
        typeof entry?.productId !== "string" ||
        !entry.productId ||
        typeof entry.quantity !== "number" ||
        !Number.isFinite(entry.quantity) ||
        entry.quantity < 1 ||
        items.some((item) => item.productId === entry.productId)
      ) {
        continue;
      }
      items.push({ productId: entry.productId, quantity: clamp(entry.quantity) });
    }
    return items.slice(0, MAX_DISTINCT_LINES);
  } catch {
    return [];
  }
}

/** `max` is the most the shop can supply (stock); the cart never goes above it. */
export function addToCart(
  items: CartItem[],
  productId: string,
  quantity = 1,
  max: number = MAX_QTY_PER_PRODUCT,
): CartItem[] {
  const limit = Math.max(1, Math.min(max, MAX_QTY_PER_PRODUCT));
  const existing = items.find((item) => item.productId === productId);
  if (existing) {
    return setQuantity(items, productId, Math.min(existing.quantity + quantity, limit));
  }
  if (items.length >= MAX_DISTINCT_LINES) return items;
  return [...items, { productId, quantity: Math.min(clamp(quantity), limit) }];
}

/** How many more of this product fit in the cart. */
export function roomLeft(items: CartItem[], productId: string, max: number): number {
  const have = items.find((item) => item.productId === productId)?.quantity ?? 0;
  return Math.max(0, Math.min(max, MAX_QTY_PER_PRODUCT) - have);
}

/** Lowers (never raises) quantities to what the shop says it can supply. */
export function clampToStock(items: CartItem[], limits: Map<string, number>): CartItem[] {
  return items.map((item) => {
    const limit = limits.get(item.productId);
    return limit != null && item.quantity > limit
      ? { productId: item.productId, quantity: Math.max(1, limit) }
      : item;
  });
}

export function setQuantity(items: CartItem[], productId: string, quantity: number): CartItem[] {
  return items.map((item) =>
    item.productId === productId ? { productId, quantity: clamp(quantity) } : item,
  );
}

export function removeFromCart(items: CartItem[], productId: string): CartItem[] {
  return items.filter((item) => item.productId !== productId);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}
