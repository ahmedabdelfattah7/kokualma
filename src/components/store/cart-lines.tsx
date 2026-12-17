/* eslint-disable @next/next/no-img-element -- pre-generated WebP (plan §3.4) */
"use client";

import Link from "next/link";
import { updateCart } from "@/components/store/cart-store";
import { removeFromCart, setQuantity } from "@/lib/cart";
import { fallbackImageWidth, imageUrl } from "@/lib/images";
import { formatEGP } from "@/lib/money";
import { MAX_QTY_PER_PRODUCT } from "@/lib/schemas/checkout";
import type { QuoteLine } from "@/server/services/quote";

export function lineProblem(line: QuoteLine): string | null {
  if (line.status === "unavailable") return "No longer available. Please remove it.";
  if (line.status === "sold_out") return "Sold out. Please remove it.";
  if (line.status === "insufficient") return `Only ${line.available} left. Please reduce it.`;
  return null;
}

export function CartLines({ lines }: { lines: QuoteLine[] }) {
  return (
    <ul className="divide-y divide-hairline border-y border-hairline">
      {lines.map((line) => {
        const problem = lineProblem(line);
        return (
          <li key={line.productId} className="flex gap-4 py-5">
            {line.image ? (
              <img
                src={imageUrl(line.image.r2KeyBase, fallbackImageWidth(line.image.width))}
                width={line.image.width}
                height={line.image.height}
                alt=""
                className="h-24 w-20 rounded-lg border border-hairline object-cover"
              />
            ) : (
              <span className="h-24 w-20 rounded-lg bg-canvas" />
            )}
            <div className="flex-1">
              <p className="font-display text-lg">
                {line.slug ? <Link href={`/product/${line.slug}`}>{line.name}</Link> : line.name}
              </p>
              {line.unitPrice ? (
                <p className="text-sm text-muted">{formatEGP(line.unitPrice)} each</p>
              ) : null}
              {problem ? <p className="mt-1 text-sm text-red-700">{problem}</p> : null}
              <div className="mt-2 flex items-center gap-4">
                {line.status === "ok" || line.status === "insufficient" ? (
                  <label className="text-sm">
                    <span className="sr-only">Quantity of {line.name}</span>
                    <select
                      value={line.quantity}
                      onChange={(event) =>
                        updateCart((items) =>
                          setQuantity(items, line.productId, Number(event.target.value)),
                        )
                      }
                      className="rounded-full border border-hairline bg-surface px-3 py-1.5"
                    >
                      {Array.from({ length: MAX_QTY_PER_PRODUCT }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                <button
                  type="button"
                  onClick={() => updateCart((items) => removeFromCart(items, line.productId))}
                  className="text-sm text-muted underline"
                >
                  Remove
                </button>
              </div>
            </div>
            {line.status === "ok" ? (
              <p className="font-medium">{formatEGP(line.unitPrice * line.quantity)}</p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
