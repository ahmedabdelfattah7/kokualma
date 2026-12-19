/* eslint-disable @next/next/no-img-element -- pre-generated WebP (plan §3.4) */
"use client";

import { Link, useLocale, useT } from "@/components/store/locale";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCart } from "@/components/store/cart-store";
import { clearAdded, dismissAdded, useCartUi } from "@/components/store/cart-ui";
import { useQuote } from "@/components/store/use-quote";
import { useStockClamp } from "@/components/store/use-stock-clamp";
import { cartCount } from "@/lib/cart";
import { fallbackImageWidth, imageUrl } from "@/lib/images";
import { formatEGP } from "@/lib/money";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Bottom sheet shown after "Add to cart": what was added, the server's subtotal, and
 * Checkout / Continue shopping. Slides up in 350ms (transform + opacity only).
 */
export function AddedSheet() {
  const { added, open } = useCartUi();
  if (!added) return null;
  return <Sheet key={added.productId} open={open} />;
}

function Sheet({ open }: { open: boolean }) {
  const { added } = useCartUi();
  const items = useCart();
  const pathname = usePathname();
  const t = useT();
  const locale = useLocale();
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const first = useRef(pathname);
  const { quote, loading } = useQuote(open ? items : []);
  useStockClamp(quote);

  // Enter and exit. Reduced motion: no movement at all.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panelEl = panel.current;
    const backdropEl = backdrop.current;
    if (!panelEl || !backdropEl) return;
    if (open) {
      opener.current = document.activeElement;
      panelEl.focus({ preventScroll: true });
      if (!reduced) {
        panelEl.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], {
          duration: 350,
          easing: EASE,
        });
        backdropEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: EASE });
      }
      return;
    }
    if (reduced) {
      clearAdded();
      return;
    }
    const slide = panelEl.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(100%)" }],
      { duration: 250, easing: "ease-in", fill: "forwards" },
    );
    backdropEl.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 250,
      fill: "forwards",
    });
    slide.onfinish = () => clearAdded();
  }, [open]);

  // Page scroll is locked on touch screens while the sheet is up.
  useEffect(() => {
    if (!open || !window.matchMedia("(pointer: coarse)").matches) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [open]);

  // Return focus to where the shopper was.
  useEffect(() => {
    const target = opener.current;
    return () => {
      if (target instanceof HTMLElement && target.isConnected)
        target.focus({ preventScroll: true });
    };
  }, []);

  // Moving to another page closes it.
  useEffect(() => {
    if (pathname !== first.current) dismissAdded();
  }, [pathname]);

  if (!added) return null;
  const line = quote?.lines.find((item) => item.productId === added.productId);
  const image = added.image ?? line?.image ?? null;
  const count = cartCount(items);
  const subtotal = !loading && quote ? quote.subtotal : null;

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      dismissAdded();
      return;
    }
    if (event.key !== "Tab" || !panel.current) return;
    const focusable = panel.current.querySelectorAll<HTMLElement>("a[href], button");
    const firstEl = focusable[0];
    const lastEl = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === panel.current) {
      event.preventDefault();
      lastEl?.focus();
    } else if (event.shiftKey && document.activeElement === firstEl) {
      event.preventDefault();
      lastEl?.focus();
    } else if (!event.shiftKey && document.activeElement === lastEl) {
      event.preventDefault();
      firstEl?.focus();
    }
  }

  return (
    <div className="fixed inset-0 z-50" onKeyDown={onKeyDown}>
      <div
        ref={backdrop}
        aria-hidden="true"
        onClick={dismissAdded}
        className="absolute inset-0 bg-night/45"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="added-title"
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 mx-auto overscroll-contain w-full max-w-md rounded-t-3xl border border-b-0 border-hairline bg-ivory px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-16px_40px_-20px_rgba(33,25,19,0.35)] outline-none sm:bottom-6 sm:rounded-3xl sm:border-b"
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-hairline" />
        <div className="flex items-center gap-4">
          {image ? (
            <img
              src={imageUrl(image.r2KeyBase, fallbackImageWidth(image.width))}
              width={image.width}
              height={image.height}
              alt=""
              className="h-20 w-16 shrink-0 rounded-lg border border-hairline object-cover"
            />
          ) : (
            <span className="h-20 w-16 shrink-0 rounded-lg bg-canvas" />
          )}
          <div className="min-w-0">
            <p
              id="added-title"
              className="text-[0.65rem] font-semibold tracking-[0.2em] text-gold-ink uppercase"
            >
              ✓ {t("Added to your cart")}
            </p>
            <p className="mt-1 truncate font-display text-xl leading-snug">{added.name}</p>
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between border-t border-hairline pt-4">
          <span className="text-sm text-muted">
            {t("Subtotal")} · {count} {count === 1 ? t("item") : t("items")}
          </span>
          <span className="font-medium tabular-nums">
            {subtotal == null ? "…" : formatEGP(subtotal, locale)}
          </span>
        </div>
        <div className="mt-4 grid gap-2">
          <Link
            href="/checkout"
            onClick={dismissAdded}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition-colors hover:bg-brand-hover"
          >
            {t("Checkout")}
          </Link>
          <button
            type="button"
            onClick={dismissAdded}
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-hairline text-xs font-semibold tracking-[0.16em] uppercase transition-colors hover:border-gold"
          >
            {t("Continue shopping")}
          </button>
          <Link
            href="/cart"
            onClick={dismissAdded}
            className="inline-flex min-h-11 items-center justify-center text-xs tracking-[0.12em] text-muted underline underline-offset-4"
          >
            {t("View cart")}
          </Link>
        </div>
      </div>
    </div>
  );
}
