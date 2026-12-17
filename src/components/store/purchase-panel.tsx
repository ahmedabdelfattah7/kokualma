"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateCart, useCart } from "@/components/store/cart-store";
import { addToCart } from "@/lib/cart";
import { MAX_QTY_PER_PRODUCT } from "@/lib/schemas/checkout";

const step = "flex h-11 w-10 items-center justify-center text-lg disabled:text-muted";

export function PurchasePanel({ productId, soldOut }: { productId: string; soldOut: boolean }) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const inCart = useCart().some((item) => item.productId === productId);

  if (soldOut) {
    return <p className="mt-8 text-sm text-muted">This fragrance is currently sold out.</p>;
  }

  return (
    <div className="mt-8">
      <div className="flex items-stretch gap-3">
        <div
          role="group"
          aria-label="Quantity"
          className="flex items-center rounded-full border border-hairline bg-surface"
        >
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={quantity <= 1}
            onClick={() => setQuantity(quantity - 1)}
            className={step}
          >
            −
          </button>
          <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={quantity >= MAX_QTY_PER_PRODUCT}
            onClick={() => setQuantity(quantity + 1)}
            className={step}
          >
            +
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            updateCart((items) => addToCart(items, productId, quantity));
            setAdded(true);
          }}
          className="flex-1 rounded-full bg-ink px-6 py-3 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition-colors hover:bg-deep"
        >
          Add to cart
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          if (!inCart) updateCart((items) => addToCart(items, productId, quantity));
          router.push("/checkout");
        }}
        className="mt-3 w-full rounded-full border border-ink px-6 py-3 text-xs font-semibold tracking-[0.16em] text-ink uppercase transition-colors hover:bg-canvas"
      >
        Buy now
      </button>
      <p className="mt-3 text-center text-xs text-muted" aria-live="polite">
        {added ? (
          <>
            Added to your cart.{" "}
            <Link href="/cart" className="underline">
              View cart
            </Link>
          </>
        ) : (
          "Cash on delivery available."
        )}
      </p>
    </div>
  );
}
