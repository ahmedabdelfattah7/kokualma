"use client";

import Link from "next/link";
import { useCart } from "@/components/store/cart-store";
import { cartCount } from "@/lib/cart";

export function CartLink() {
  const count = cartCount(useCart());
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="inline-flex items-center gap-2 text-[0.7rem] font-semibold tracking-[0.18em] text-ink uppercase transition-colors hover:text-gold-ink"
    >
      <span>Cart</span>
      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-hairline bg-surface px-1 text-[0.625rem] tracking-normal text-muted">
        {count}
      </span>
    </Link>
  );
}
