import type { Metadata } from "next";
import { Link } from "@/components/store/locale";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/store/product-card";
import { ProductGallery } from "@/components/store/product-gallery";
import { PurchasePanel } from "@/components/store/purchase-panel";
import { SeasonBars } from "@/components/store/season-bars";
import { alternates, localeHref } from "@/lib/i18n";
import { imageUrl } from "@/lib/images";
import { formatEGP } from "@/lib/money";
import { buildProductJsonLd } from "@/lib/product-jsonld";
import { MAX_QTY_PER_PRODUCT } from "@/lib/schemas/checkout";
import { getSiteUrl } from "@/lib/site";
import { effectivePrice, isSoldOut, metaDescription } from "@/lib/storefront";
import { pageLocale } from "@/server/locale";
import {
  getCachedCatalogue,
  getCatalogue,
  localizeProducts,
  relatedProducts,
} from "@/server/storefront";

// Catalogue pages are prerendered/ISR-cached and refreshed on demand via revalidateTag("products").
export const revalidate = false;

export async function generateStaticParams() {
  const { products } = await getCachedCatalogue();
  return products.map((product) => ({ slug: product.slug }));
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  const { slug } = await params;
  const products = localizeProducts((await getCatalogue()).products, locale);
  const product = products.find((item) => item.slug === slug);
  if (!product) return { title: t("Product not found") };

  const siteUrl = getSiteUrl();
  const links = alternates(locale, `/product/${product.slug}`, siteUrl);
  const canonical = links.canonical;
  const description = metaDescription(product.description);
  const primary = product.images[0];
  const image = primary
    ? {
        url: `${siteUrl}${imageUrl(primary.r2KeyBase, primary.width)}`,
        width: primary.width,
        height: primary.height,
        alt: primary.alt,
      }
    : undefined;
  const socialTitle = `${product.name} — ${t("Extrait de Parfum")} | KUKO ALMA`;

  return {
    title: `${product.name} — ${t("Extrait de Parfum")}`,
    description,
    alternates: links,
    openGraph: {
      title: socialTitle,
      description,
      url: canonical,
      siteName: "KUKO ALMA",
      type: "website",
      images: image ? [image] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: image ? [image.url] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { locale, t } = await pageLocale(params);
  const { slug } = await params;
  const products = localizeProducts((await getCatalogue()).products, locale);
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();

  const related = relatedProducts(products, product);
  const soldOut = isSoldOut(product);
  const onSale = product.salePrice != null;
  const siteUrl = getSiteUrl();

  const jsonLd = buildProductJsonLd({
    name: product.name,
    slug: product.slug,
    description: product.description,
    categoryName: product.category.name,
    price: product.price,
    salePrice: product.salePrice,
    stock: product.stock,
    images: product.images.map((image) => ({
      url: `${siteUrl}${imageUrl(image.r2KeyBase, image.width)}`,
      width: image.width,
      height: image.height,
    })),
    siteUrl,
    path: localeHref(locale, `/product/${product.slug}`),
  });

  const noteGroups = [
    { label: t("Top notes"), value: product.notesTop },
    { label: t("Heart notes"), value: product.notesHeart },
    { label: t("Base notes"), value: product.notesBase },
  ].filter((group): group is { label: string; value: string } => Boolean(group.value));

  return (
    <main id="main" className="mx-auto max-w-[1280px] px-5 py-8 sm:px-8 sm:py-12">
      <nav
        aria-label={t("Breadcrumb")}
        className="text-[0.7rem] tracking-[0.16em] text-muted uppercase"
      >
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link
              href="/"
              className="-mx-2.5 inline-flex min-h-11 items-center px-2.5 transition-colors hover:text-gold-ink"
            >
              {t("Home")}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/shop/${product.category.slug}`}
              className="-mx-2.5 inline-flex min-h-11 items-center px-2.5 transition-colors hover:text-gold-ink"
            >
              {product.category.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-14">
        <ProductGallery images={product.images} productName={product.name} />

        <div className="lg:pt-2">
          <p className="text-[0.7rem] font-semibold tracking-[0.24em] text-gold-ink uppercase">
            {product.category.name} · {t("Extrait de Parfum")}
          </p>
          <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">{product.name}</h1>
          {product.inspiredBy ? (
            <p className="mt-3 text-sm text-muted sm:text-base">
              {t("Inspired by")} <bdi className="text-ink">{product.inspiredBy}</bdi>
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="font-display text-3xl">
              {formatEGP(effectivePrice(product), locale)}
            </span>
            {onSale ? (
              <>
                <s className="text-base text-muted">{formatEGP(product.price, locale)}</s>
                <span className="rounded-full border border-gold px-2.5 py-0.5 text-[0.625rem] font-semibold tracking-[0.16em] text-gold-ink uppercase">
                  {t("Sale")}
                </span>
              </>
            ) : null}
          </div>

          <p className="mt-3 flex items-center gap-2 text-xs tracking-[0.12em] uppercase">
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${soldOut ? "bg-taupe" : "bg-gold"}`}
              aria-hidden="true"
            />
            <span className={soldOut ? "text-muted" : "text-ink"}>
              {soldOut ? t("Sold out") : t("In stock")}
            </span>
          </p>
          {product.sizeMl ? (
            <p className="mt-2 text-sm text-muted">
              {product.sizeMl} {t("ml")}
            </p>
          ) : null}

          <PurchasePanel
            key={product.id}
            productId={product.id}
            name={product.name}
            price={effectivePrice(product)}
            maxQty={Math.min(product.stock, MAX_QTY_PER_PRODUCT)}
            image={
              product.images[0]
                ? {
                    r2KeyBase: product.images[0].r2KeyBase,
                    width: product.images[0].width,
                    height: product.images[0].height,
                  }
                : null
            }
            soldOut={soldOut}
          />

          {product.description ? (
            <section className="reveal mt-9 border-t border-hairline pt-6">
              <p className="text-sm leading-7 text-ink/90 sm:text-[0.9375rem]">
                {product.description}
              </p>
            </section>
          ) : null}

          {noteGroups.length > 0 ? (
            <section
              className="reveal mt-8 border-t border-hairline pt-6"
              aria-labelledby="notes-heading"
            >
              <h2 id="notes-heading" className="font-display text-xl">
                {t("Fragrance notes")}
              </h2>
              <dl className="mt-4 space-y-4">
                {noteGroups.map((group) => (
                  <div key={group.label}>
                    <dt className="text-[0.65rem] font-semibold tracking-[0.18em] text-muted uppercase">
                      {group.label}
                    </dt>
                    <dd className="mt-1 text-sm leading-6 text-ink">{group.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {product.season ? (
            <section className="reveal mt-8 border-t border-hairline pt-6">
              <SeasonBars season={product.season} />
            </section>
          ) : null}
        </div>
      </div>

      {related.length > 0 ? (
        <section
          className="mt-16 border-t border-hairline pt-10 sm:mt-20"
          aria-labelledby="related-heading"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="related-heading" className="text-2xl sm:text-3xl">
              {t("More from {name}", { name: product.category.name })}
            </h2>
            <Link
              href={`/shop/${product.category.slug}`}
              className="inline-flex min-h-11 items-center text-xs font-semibold tracking-[0.16em] text-gold-ink uppercase transition-colors hover:text-ink"
            >
              {t("View all")}
            </Link>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
            {related.map((item) => (
              <li key={item.id}>
                <ProductCard product={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </main>
  );
}
