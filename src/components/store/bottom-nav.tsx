"use client";

import { Link, useStorePath, useT } from "@/components/store/locale";
import { useEffect, useState } from "react";
import { CartBadge } from "@/components/store/cart-badge";
import { useCart } from "@/components/store/cart-store";
import { cartCount } from "@/lib/cart";

const MESSAGE = "Hello KUKO ALMA, I have a question about your fragrances.";

const icon = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const Icons = {
  home: (
    <svg {...icon}>
      <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z" />
    </svg>
  ),
  shop: (
    <svg {...icon}>
      <path d="M10 3h4v3h-4zM9 6h6l1 3v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9z" />
    </svg>
  ),
  search: (
    <svg {...icon}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  ),
  cart: (
    <svg {...icon}>
      <path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  ),
  whatsapp: (
    <svg {...icon}>
      <path d="M4 20l1.2-4A8 8 0 1 1 8 18.8z" />
      <path d="M9.2 8.8c.3 2.6 2.4 4.6 5 5l1-1.2-1.8-.9-.7.6a3.3 3.3 0 0 1-1.6-1.6l.6-.7-.9-1.8z" />
    </svg>
  ),
};

const item =
  "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.625rem] font-semibold tracking-[0.08em] uppercase transition-[color,opacity] active:opacity-60";

/** Phone navigation: Home, Shop, Search, Cart, WhatsApp. Hidden on desktop and at checkout. */
export function BottomNav() {
  const pathname = useStorePath();
  const t = useT();
  const count = cartCount(useCart());
  const [whatsapp, setWhatsapp] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/store-info", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { whatsapp?: string | null } | null) => setWhatsapp(data?.whatsapp ?? null))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (pathname === "/checkout") return null;

  const here = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  const tone = (active: boolean) => (active ? "text-gold-ink" : "text-ink/70");
  const shopActive = here("/shop") || here("/product");

  return (
    <nav
      aria-label={t("Quick navigation")}
      className="dock fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-ivory pb-[env(safe-area-inset-bottom)] ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)] lg:hidden"
    >
      <ul className={`mx-auto grid max-w-lg ${whatsapp ? "grid-cols-5" : "grid-cols-4"}`}>
        <li>
          <Link
            href="/"
            aria-current={here("/") ? "page" : undefined}
            className={`${item} ${tone(here("/"))}`}
          >
            {Icons.home}
            {t("Home")}
          </Link>
        </li>
        <li>
          <Link
            href="/shop"
            aria-current={pathname === "/shop" ? "page" : undefined}
            className={`${item} ${tone(shopActive)}`}
          >
            {Icons.shop}
            {t("Shop")}
          </Link>
        </li>
        <li>
          <Link
            href="/shop#search"
            onClick={(event) => {
              const field = document.getElementById("shop-search");
              if (!field) return;
              event.preventDefault();
              field.scrollIntoView({ block: "center" });
              field.focus();
            }}
            className={`${item} ${tone(false)}`}
          >
            {Icons.search}
            {t("Search")}
          </Link>
        </li>
        <li>
          <Link
            href="/cart"
            aria-label={`${t("Cart")}, ${count} ${count === 1 ? t("item") : t("items")}`}
            aria-current={here("/cart") ? "page" : undefined}
            className={`${item} ${tone(here("/cart"))}`}
          >
            <span className="relative">
              {Icons.cart}
              {count > 0 ? (
                <CartBadge
                  count={count}
                  className="absolute -end-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-ink px-1 text-[0.5625rem] leading-none tracking-normal text-ivory"
                />
              ) : null}
            </span>
            {t("Cart")}
          </Link>
        </li>
        {whatsapp ? (
          <li>
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(t(MESSAGE))}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${item} ${tone(false)}`}
            >
              {Icons.whatsapp}
              {t("WhatsApp")}
            </a>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
