"use client";

import Link from "next/link";
import { CartBadge } from "@/components/store/cart-badge";
import { useCart } from "@/components/store/cart-store";
import { cartCount } from "@/lib/cart";

export function CartLink() {
  const count = cartCount(useCart());
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="-me-2 inline-flex min-h-11 items-center gap-2 px-2 text-[0.7rem] font-semibold tracking-[0.18em] text-ink uppercase transition-colors hover:text-gold-ink"
    >
      <span>Cart</span>
      <CartBadge
        count={count}
        className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-hairline bg-surface px-1 text-[0.625rem] tracking-normal text-muted"
      />
    </Link>
  );
}
