"use client";

import Link from "next/link";
import { CartLines, lineProblem } from "@/components/store/cart-lines";
import { useCart, useHydrated } from "@/components/store/cart-store";
import { useQuote } from "@/components/store/use-quote";
import { formatEGP } from "@/lib/money";

export function CartView() {
  const items = useCart();
  const hydrated = useHydrated();
  const { quote, error, loading, refresh } = useQuote(items);

  if (!hydrated) return <p className="mt-10 text-center text-muted">Loading your cart…</p>;
  if (items.length === 0) {
    return (
      <div className="mt-10 text-center">
        <p className="text-muted">Your cart is empty.</p>
        <Link
          href="/shop"
          className="mt-6 inline-block rounded-full bg-ink px-8 py-3 text-xs font-semibold tracking-[0.16em] text-ivory uppercase"
        >
          Shop all fragrances
        </Link>
      </div>
    );
  }
  if (error) {
    return (
      <p role="alert" className="mt-10 text-center">
        {error}{" "}
        <button type="button" onClick={refresh} className="underline">
          Try again
        </button>
      </p>
    );
  }
  if (!quote) return <p className="mt-10 text-center text-muted">Loading your cart…</p>;

  const blocked = quote.lines.some((line) => lineProblem(line));
  return (
    <div className="mt-10">
      <CartLines lines={quote.lines} />
      <div className="mt-6 flex justify-between text-lg">
        <span>Subtotal</span>
        <span className="font-medium">{loading ? "…" : formatEGP(quote.subtotal)}</span>
      </div>
      <p className="mt-1 text-sm text-muted">Delivery is calculated at checkout.</p>
      {blocked ? (
        <p className="mt-6 text-center text-sm text-red-700">
          Fix the items marked above to continue.
        </p>
      ) : (
        <Link
          href="/checkout"
          className="mt-6 block rounded-full bg-ink px-8 py-4 text-center text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition-colors hover:bg-deep"
        >
          Checkout
        </Link>
      )}
    </div>
  );
}
