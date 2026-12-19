"use client";

/* eslint-disable @next/next/no-img-element -- plain <img> with pre-generated WebP srcSet (plan §3.4); no on-the-fly optimiser */
import { Link, useLocale, useT } from "@/components/store/locale";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import type { StoreProduct } from "@/db/queries/storefront";
import { fallbackImageWidth, imageSrcSet, imageUrl } from "@/lib/images";
import { formatEGP } from "@/lib/money";
import { MAX_QTY_PER_PRODUCT } from "@/lib/schemas/checkout";
import { effectivePrice, isSoldOut } from "@/lib/storefront";

export interface ProductCardProps {
  product: StoreProduct;
  /** Responsive sizes hint for the card image (defaults to a 2-up mobile / 4-up desktop grid). */
  sizes?: string;
  headingLevel?: "h2" | "h3";
  priority?: boolean;
}

/**
 * Single product card (plan §6): 4:5 image, serif name, muted "Inspired by", price with
 * struck old price, sale/sold-out badge, hover cross-fade to the second image on
 * hover-capable devices, and an always-visible add-to-cart button.
 */
export function ProductCard({
  product,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  headingLevel = "h3",
  priority = false,
}: ProductCardProps) {
  const t = useT();
  const locale = useLocale();
  const soldOut = isSoldOut(product);
  const onSale = product.salePrice != null;
  const [primary, secondary] = product.images;
  const Heading = headingLevel;
  const productHref = `/product/${product.slug}`;

  return (
    <article
      className="product-card group flex h-full flex-col"
      data-testid="product-card"
      data-slug={product.slug}
    >
      <Link
        href={productHref}
        aria-label={`${product.name}${soldOut ? ` — ${t("Sold out")}` : ""}`}
        className="relative block aspect-[4/5] overflow-hidden rounded-xl border border-hairline bg-surface"
      >
        {primary ? (
          <img
            src={imageUrl(primary.r2KeyBase, fallbackImageWidth(primary.width))}
            srcSet={imageSrcSet(primary.r2KeyBase, primary.width)}
            sizes={sizes}
            width={primary.width}
            height={primary.height}
            alt={primary.alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            className="product-card-primary absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center bg-canvas text-xs tracking-wide text-muted uppercase">
            {t("No image")}
          </span>
        )}
        {secondary ? (
          <img
            src={imageUrl(secondary.r2KeyBase, fallbackImageWidth(secondary.width))}
            srcSet={imageSrcSet(secondary.r2KeyBase, secondary.width)}
            sizes={sizes}
            width={secondary.width}
            height={secondary.height}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="product-card-secondary absolute inset-0 h-full w-full object-cover opacity-0"
          />
        ) : null}
        {onSale || soldOut ? (
          <span className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
            {onSale ? (
              <span className="rounded-full border border-gold bg-ivory/95 px-2.5 py-0.5 text-[0.625rem] font-semibold tracking-[0.16em] text-gold-ink uppercase">
                {t("Sale")}
              </span>
            ) : null}
            {soldOut ? (
              <span className="rounded-full border border-taupe bg-ivory/95 px-2.5 py-0.5 text-[0.625rem] font-semibold tracking-[0.16em] text-muted uppercase">
                {t("Sold out")}
              </span>
            ) : null}
          </span>
        ) : null}
      </Link>

      <div className="mt-3 flex flex-1 flex-col">
        <Heading className="font-display text-lg leading-snug sm:text-xl">
          <Link
            href={productHref}
            className="-my-2.5 inline-block min-w-11 py-2.5 transition-colors hover:text-gold-ink"
          >
            {product.name}
          </Link>
        </Heading>
        {product.inspiredBy ? (
          <p className="mt-1 text-xs leading-relaxed text-muted sm:text-[0.8125rem]">
            {t("Inspired by")} <bdi>{product.inspiredBy}</bdi>
          </p>
        ) : null}
        <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-medium">{formatEGP(effectivePrice(product), locale)}</span>
          {onSale ? (
            <s className="text-xs text-muted sm:text-sm">{formatEGP(product.price, locale)}</s>
          ) : null}
        </p>
        <div className="mt-3.5 flex flex-1 items-end">
          {soldOut ? (
            <button
              type="button"
              disabled
              className="min-h-11 w-full cursor-not-allowed rounded-full border border-hairline bg-canvas px-4 py-2.5 text-xs font-semibold tracking-[0.14em] text-muted uppercase"
            >
              {t("Sold out")}
            </button>
          ) : (
            <AddToCartButton
              productId={product.id}
              name={product.name}
              maxQty={Math.min(product.stock, MAX_QTY_PER_PRODUCT)}
              image={
                primary
                  ? { r2KeyBase: primary.r2KeyBase, width: primary.width, height: primary.height }
                  : null
              }
            />
          )}
        </div>
      </div>
    </article>
  );
}
