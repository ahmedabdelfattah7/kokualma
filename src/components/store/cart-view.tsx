"use client";

import Link from "next/link";
import { CartLines, lineProblem } from "@/components/store/cart-lines";
import { useCart, useHydrated } from "@/components/store/cart-store";
import { useCartUi } from "@/components/store/cart-ui";
import { useQuote } from "@/components/store/use-quote";
import { useStockClamp } from "@/components/store/use-stock-clamp";
import { formatEGP } from "@/lib/money";

export function CartView() {
  const items = useCart();
  const hydrated = useHydrated();
  const { quote, error, loading, refresh } = useQuote(items);
  const { stockNotice } = useCartUi();
  useStockClamp(quote);

  if (!hydrated) return <p className="mt-10 text-center text-muted">Loading your cart…</p>;
  if (items.length === 0) {
    return (
      <div className="mt-10 text-center">
        <p className="text-muted">Your cart is empty.</p>
        <Link
          href="/shop"
          className="mt-6 inline-flex min-h-12 items-center rounded-full bg-brand px-8 text-xs font-semibold tracking-[0.16em] text-ivory uppercase"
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
        <button
          type="button"
          onClick={refresh}
          className="inline-flex min-h-11 items-center underline"
        >
          Try again
        </button>
      </p>
    );
  }
  if (!quote) return <p className="mt-10 text-center text-muted">Loading your cart…</p>;

  // Lines above stock are lowered automatically; until that settles, no total is shown.
  const settling = loading || quote.lines.some((line) => line.status === "insufficient");
  const hasPriced = quote.lines.some((line) => line.status === "ok");
  const blocked = quote.lines.some(
    (line) => line.status === "unavailable" || line.status === "sold_out",
  );
  const checkout =
    "mt-6 flex min-h-14 items-center justify-center rounded-full px-8 text-center text-xs font-semibold tracking-[0.16em] uppercase transition-colors";

  return (
    <div className="mt-10">
      <CartLines lines={quote.lines} />
      {stockNotice ? (
        <p role="status" className="mt-4 rounded-lg bg-canvas px-4 py-3 text-sm">
          {stockNotice}
        </p>
      ) : null}
      {hasPriced ? (
        <>
          <div className="mt-6 flex justify-between text-lg">
            <span>Subtotal</span>
            <span className="font-medium tabular-nums">
              {settling ? "…" : formatEGP(quote.subtotal)}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">Delivery is calculated at checkout.</p>
        </>
      ) : (
        <p className="mt-6 text-center text-sm text-muted">
          Nothing in your cart can be ordered right now.
        </p>
      )}
      {blocked || !hasPriced ? (
        <>
          <button
            type="button"
            disabled
            className={`${checkout} w-full cursor-not-allowed bg-brand text-ivory opacity-50`}
          >
            Checkout
          </button>
          <p className="mt-3 text-center text-sm text-red-700">
            {quote.lines.map((line) => lineProblem(line)).find(Boolean) ??
              "Remove the items marked above to continue."}
          </p>
        </>
      ) : (
        <Link
          href="/checkout"
          aria-disabled={settling}
          onClick={(event) => {
            if (settling) event.preventDefault();
          }}
          className={`${checkout} bg-brand text-ivory hover:bg-brand-hover ${settling ? "opacity-60" : ""}`}
        >
          Checkout
        </Link>
      )}
    </div>
  );
}
