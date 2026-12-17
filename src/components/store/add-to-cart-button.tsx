"use client";

import { useState } from "react";
import { updateCart } from "@/components/store/cart-store";
import { addToCart } from "@/lib/cart";

export function AddToCartButton({ productId, name }: { productId: string; name: string }) {
  const [added, setAdded] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Add ${name} to cart`}
      onClick={() => {
        updateCart((items) => addToCart(items, productId));
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1800);
      }}
      className="w-full rounded-full border border-ink bg-ink px-4 py-2.5 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition-colors hover:bg-deep"
    >
      <span aria-live="polite">{added ? "Added ✓" : "Add to cart"}</span>
    </button>
  );
}
