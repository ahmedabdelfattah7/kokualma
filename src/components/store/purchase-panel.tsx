"use client";

import { Link, useLocale, useLocaleRouter, useT } from "@/components/store/locale";
import { useEffect, useRef, useState } from "react";
import { AddButton } from "@/components/store/add-button";
import { QuantityStepper } from "@/components/store/quantity-stepper";
import { useAddToCart, type AddTarget } from "@/components/store/use-add-to-cart";
import { formatEGP } from "@/lib/money";

interface Props extends AddTarget {
  price: number;
  soldOut: boolean;
}

export function PurchasePanel({ soldOut, price, ...target }: Props) {
  const router = useLocaleRouter();
  const t = useT();
  const locale = useLocale();
  const [quantity, setQuantity] = useState(1);
  const { add, added, limit, room, inCart } = useAddToCart(target);
  const cta = useRef<HTMLDivElement>(null);
  const [barShown, setBarShown] = useState(false);

  // The sticky bar appears once the main buttons have scrolled up out of view, and steps
  // aside again at the footer.
  useEffect(() => {
    const node = cta.current;
    if (!node) return;
    let past = false;
    let footerVisible = false;
    const update = () => setBarShown(past && !footerVisible);
    const watchCta = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      update();
    });
    watchCta.observe(node);
    const footer = document.querySelector("footer");
    const watchFooter = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      footerVisible = entry.isIntersecting;
      update();
    });
    if (footer) watchFooter.observe(footer);
    return () => {
      watchCta.disconnect();
      watchFooter.disconnect();
    };
  }, [soldOut]);

  if (soldOut) {
    return <p className="mt-8 text-sm text-muted">{t("This fragrance is currently sold out.")}</p>;
  }

  const max = Math.max(1, Math.min(target.maxQty, room || 1));
  const shown = Math.min(quantity, max);

  return (
    <div className="mt-8">
      <div ref={cta}>
        <div className="flex items-stretch gap-3">
          <QuantityStepper value={shown} max={max} label={t("Quantity")} onChange={setQuantity} />
          <AddButton
            added={added}
            name={target.name}
            onClick={() => add(shown)}
            className="flex-1 px-6 py-3"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (!inCart && !add(shown, false)) return;
            router.push("/checkout");
          }}
          className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-full border border-brand px-6 py-3 text-xs font-semibold tracking-[0.16em] text-brand uppercase transition-colors hover:bg-canvas"
        >
          {t("Buy now")}
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-muted" aria-live="polite">
        {limit ??
          (added ? (
            <>
              {t("Added to your cart.")}{" "}
              <Link href="/cart" className="underline">
                {t("View cart")}
              </Link>
            </>
          ) : (
            t("Cash on delivery available.")
          ))}
      </p>

      <div
        inert={!barShown}
        aria-hidden={!barShown}
        className={`dock fixed inset-x-0 bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom))] z-30 border-t border-hairline bg-ivory ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] py-2.5 shadow-[0_-10px_24px_-16px_rgba(33,25,19,0.3)] transition-[transform,opacity] duration-[250ms] ease-out lg:hidden ${
          barShown ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base leading-tight">{target.name}</p>
            <p className="text-sm tabular-nums text-muted">{formatEGP(price, locale)}</p>
          </div>
          <AddButton added={added} name={target.name} onClick={() => add(shown)} className="px-7" />
        </div>
      </div>
    </div>
  );
}
