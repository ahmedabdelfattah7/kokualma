/* eslint-disable @next/next/no-img-element -- static photos, no on-the-fly optimiser (plan §3.4) */
import Link from "next/link";
import { ProductCard } from "@/components/store/product-card";
import { getCatalogue } from "@/server/storefront";

export const revalidate = false;

// Same three panels as the current kukoalma.com home page. Owner-supplied generated photos.
const PANELS = [
  { href: "/shop/men", label: "Men", image: "men", position: "object-[50%_22%]" },
  { href: "/shop/unisex", label: "Unisex", image: "unisex", position: "object-[50%_4%]" },
  { href: "/shop/women", label: "Women", image: "women", position: "object-[50%_8%]" },
];

const photo = (name: string) => ({
  src: `/home/${name}-1024.webp`,
  srcSet: `/home/${name}-600.webp 600w, /home/${name}-1024.webp 1024w`,
  width: 1024,
  height: 1536,
});

// The four shown on the current home page; admin "featured" flags take over once set.
const FALLBACK_FEATURED = ["bonbon", "primal", "sky", "vim"];

export default async function HomePage() {
  const { cachedAt, products } = await getCatalogue();
  const flagged = products.filter((product) => product.isFeatured);
  const featured = (
    flagged.length > 0
      ? flagged
      : FALLBACK_FEATURED.flatMap((slug) => products.filter((product) => product.slug === slug))
  ).slice(0, 4);

  return (
    <main id="main" data-cached-at={cachedAt}>
      <section aria-labelledby="hero-heading" className="bg-night">
        <h1
          id="hero-heading"
          className="hero-rise px-5 py-6 text-center text-xl text-ivory sm:py-8 sm:text-3xl"
        >
          Luxury Extrait de Parfum Collection
        </h1>
        {/* The photos fade up into the heading's colour, so the two read as one picture. */}
        <ul className="relative grid gap-px md:grid-cols-[1fr_1.5fr_1fr]">
          {PANELS.map((panel) => (
            <li key={panel.href}>
              <Link
                href={panel.href}
                className="panel group relative block h-[22rem] overflow-hidden md:h-[40rem]"
              >
                <img
                  {...photo(panel.image)}
                  sizes="(min-width: 768px) 43vw, 100vw"
                  alt=""
                  className={`panel-photo absolute inset-0 h-full w-full object-cover ${panel.position}`}
                />
                <span className="panel-shade absolute inset-0 bg-night/25" />
                <span className="absolute inset-x-0 bottom-8 flex justify-center md:bottom-14">
                  <span className="rounded-md border border-ivory/80 bg-night/40 px-8 py-3.5 text-xs font-bold tracking-[0.22em] text-ivory uppercase transition-colors duration-200 group-[.is-pressed]:bg-ivory group-[.is-pressed]:text-ink group-hover:bg-ivory group-hover:text-ink group-focus-visible:bg-ivory group-focus-visible:text-ink">
                    {panel.label}
                  </span>
                </span>
              </Link>
            </li>
          ))}
          <li
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-night to-transparent md:h-36"
          />
        </ul>
      </section>

      <section
        aria-labelledby="deals-heading"
        className="mx-auto max-w-[1280px] px-5 pt-16 sm:px-8"
      >
        <div className="reveal grid overflow-hidden rounded-2xl bg-brand text-ivory md:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col justify-center bg-linear-to-b from-brand from-30% to-rozella p-8 sm:p-16 md:bg-linear-to-r">
            <p className="text-xs tracking-[0.32em] text-ivory/75 uppercase">Limited time</p>
            <h2 id="deals-heading" className="mt-4 text-3xl sm:text-4xl">
              KUKO ALMA Signature Deals
            </h2>
            <p className="mt-4 max-w-md leading-7 text-ivory/80">
              Discover your signature scent from our luxury extrait de parfum collection, with
              offers on selected KUKO ALMA fragrances.
            </p>
            <Link
              href="/shop"
              className="mt-10 self-start rounded-md bg-ivory px-8 py-4 text-sm font-semibold text-ink transition-colors duration-200 hover:bg-gold"
            >
              Grab the deal now
            </Link>
          </div>
          <Link href="/product/rozella" className="relative block h-[26rem] md:h-[42rem]">
            <img
              src="/home/rozela-946.webp"
              srcSet="/home/rozela-600.webp 600w, /home/rozela-946.webp 946w"
              width={946}
              height={1663}
              sizes="(min-width: 768px) 45vw, 100vw"
              alt="KUKO ALMA Rozela extrait de parfum"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-[50%_22%]"
            />
            <span className="absolute inset-x-0 top-0 h-10 bg-linear-to-b from-rozella to-transparent md:end-auto md:h-full md:w-28 md:bg-linear-to-r" />
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="discover-heading"
        className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24"
      >
        <div className="reveal text-center">
          <h2 id="discover-heading" className="text-3xl sm:text-4xl">
            Discover the World of KUKO ALMA
          </h2>
          <p className="mt-4 text-muted">Where artistry meets intensity in every drop.</p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {featured.map((product) => (
            <li key={product.id} className="reveal">
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
        <div className="mt-12 text-center">
          <Link
            href="/shop"
            className="inline-block rounded-full bg-brand px-9 py-3.5 text-xs font-semibold tracking-[0.2em] text-ivory uppercase transition-colors duration-200 hover:bg-gold-ink"
          >
            Shop all
          </Link>
        </div>
      </section>
    </main>
  );
}
