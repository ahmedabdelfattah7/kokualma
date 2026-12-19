/* eslint-disable @next/next/no-img-element -- pre-generated WebP (plan §3.4) */
"use client";

import type { Translate } from "@/lib/i18n";
import { Link, useLocale, useT } from "@/components/store/locale";
import { updateCart } from "@/components/store/cart-store";
import { QuantityStepper } from "@/components/store/quantity-stepper";
import { removeFromCart, setQuantity } from "@/lib/cart";
import { fallbackImageWidth, imageUrl } from "@/lib/images";
import { formatEGP } from "@/lib/money";
import { MAX_QTY_PER_PRODUCT } from "@/lib/schemas/checkout";
import type { QuoteLine } from "@/server/services/quote";

export function lineProblem(line: QuoteLine, t: Translate): string | null {
  if (line.status === "unavailable") return t("No longer available. Please remove it.");
  if (line.status === "sold_out") return t("Sold out. Please remove it.");
  if (line.status === "insufficient") return t("Only {n} left.", { n: line.available ?? 0 });
  return null;
}

export function CartLines({ lines }: { lines: QuoteLine[] }) {
  const t = useT();
  const locale = useLocale();
  return (
    <ul className="divide-y divide-hairline border-y border-hairline">
      {lines.map((line) => {
        const problem = lineProblem(line, t);
        const href = line.slug ? `/product/${line.slug}` : null;
        const thumb = line.image ? (
          <img
            src={imageUrl(line.image.r2KeyBase, fallbackImageWidth(line.image.width))}
            width={line.image.width}
            height={line.image.height}
            alt=""
            className="h-24 w-20 rounded-lg border border-hairline object-cover"
          />
        ) : (
          <span className="block h-24 w-20 rounded-lg bg-canvas" />
        );
        const atLimit = line.maxQty > 0 && line.quantity >= line.maxQty;
        return (
          <li key={line.productId} className="flex gap-4 py-5">
            {href ? (
              <Link href={href} tabIndex={-1} aria-hidden="true" className="shrink-0 self-start">
                {thumb}
              </Link>
            ) : (
              <span className="shrink-0 self-start">{thumb}</span>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-snug">
                {href ? (
                  <Link href={href} className="-my-3 inline-block min-w-11 py-3">
                    {line.name}
                  </Link>
                ) : (
                  t(line.name)
                )}
              </p>
              {line.unitPrice ? (
                <p className="text-sm text-muted">
                  {formatEGP(line.unitPrice, locale)} {t("each")}
                </p>
              ) : null}
              {problem ? <p className="mt-1 text-sm text-red-700">{problem}</p> : null}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                {line.status === "ok" || line.status === "insufficient" ? (
                  <QuantityStepper
                    label={t("Quantity of {name}", { name: line.name })}
                    value={line.quantity}
                    max={Math.max(line.maxQty, 1)}
                    onChange={(value) =>
                      updateCart((items) => setQuantity(items, line.productId, value))
                    }
                  />
                ) : null}
                <button
                  type="button"
                  onClick={() => updateCart((items) => removeFromCart(items, line.productId))}
                  className="inline-flex min-h-11 items-center px-2 text-sm text-muted underline underline-offset-4"
                >
                  {t("Remove")}
                </button>
              </div>
              {atLimit && line.status === "ok" ? (
                <p className="text-xs text-muted">
                  {line.maxQty < MAX_QTY_PER_PRODUCT
                    ? t("Only {n} available.", { n: line.maxQty })
                    : t("Most you can order is {n}.", { n: MAX_QTY_PER_PRODUCT })}
                </p>
              ) : null}
            </div>
            {line.status === "ok" ? (
              <p className="font-medium tabular-nums">
                {formatEGP(line.unitPrice * line.quantity, locale)}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
