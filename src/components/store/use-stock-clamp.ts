"use client";

import { useEffect } from "react";
import { updateCart } from "@/components/store/cart-store";
import { setStockNotice } from "@/components/store/cart-ui";
import { clampToStock } from "@/lib/cart";
import type { Quote } from "@/server/services/quote";

/**
 * When the shop has fewer than the cart asks for, lower the cart to what is in stock
 * (never raise it) and say so. The subtotal then covers every line instead of dropping one.
 */
export function useStockClamp(quote: Quote | null): void {
  // The message belongs to this screen only.
  useEffect(() => () => setStockNotice(null), []);
  useEffect(() => {
    if (!quote) return;
    const short = quote.lines.filter((line) => line.status === "insufficient");
    if (short.length === 0) return;
    updateCart((items) =>
      clampToStock(items, new Map(short.map((line) => [line.productId, line.available ?? 1]))),
    );
    setStockNotice(
      short
        .map(
          (line) => `Only ${line.available} of ${line.name} in stock, so we lowered your quantity.`,
        )
        .join(" "),
    );
  }, [quote]);
}
