"use client";

/* eslint-disable @next/next/no-img-element -- plain <img> with pre-generated WebP srcSet (plan §3.4); no on-the-fly optimiser */
import { useT } from "@/components/store/locale";
import { useState } from "react";
import type { StoreProductImage } from "@/db/queries/storefront";
import { fallbackImageWidth, imageSrcSet, imageUrl } from "@/lib/images";
import { sortProductImages } from "@/lib/storefront";

export function ProductGallery({
  images,
  productName,
}: {
  images: StoreProductImage[];
  productName: string;
}) {
  const t = useT();
  const sorted = sortProductImages(images);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = sorted.find((image) => image.id === activeId) ?? sorted[0];

  if (!active) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-2xl border border-hairline bg-surface text-xs tracking-wide text-muted uppercase">
        {t("No image available")}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-hairline bg-surface">
        <img
          key={active.id}
          src={imageUrl(active.r2KeyBase, fallbackImageWidth(active.width))}
          srcSet={imageSrcSet(active.r2KeyBase, active.width)}
          sizes="(min-width: 1024px) 56vw, 100vw"
          width={active.width}
          height={active.height}
          alt={active.alt}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      {sorted.length > 1 ? (
        <ul className="flex gap-3" aria-label={t("{name} images", { name: productName })}>
          {sorted.map((image, index) => {
            const selected = image.id === active.id;
            return (
              <li key={image.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(image.id)}
                  aria-label={t("Show image {n} of {total}", {
                    n: index + 1,
                    total: sorted.length,
                  })}
                  aria-pressed={selected}
                  className={`relative block h-20 w-16 overflow-hidden rounded-lg border bg-surface transition-colors sm:h-24 sm:w-[4.8rem] ${
                    selected ? "border-gold-ink" : "border-hairline hover:border-gold"
                  }`}
                >
                  <img
                    src={imageUrl(image.r2KeyBase, image.width < 400 ? image.width : 400)}
                    width={image.width}
                    height={image.height}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
