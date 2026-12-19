import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopView } from "@/components/store/shop-view";
import { SHOP_CATEGORIES } from "@/lib/shop";
import { alternates } from "@/lib/i18n";
import { pageLocale } from "@/server/locale";
import { getCatalogue, localizeProducts } from "@/server/storefront";

export const revalidate = false;
export const dynamicParams = false;

export function generateStaticParams() {
  return SHOP_CATEGORIES.map((category) => ({ category: category.slug }));
}

const HERO_VIDEOS = {
  men: { name: "men", position: "object-[63%_20%]" },
  women: { name: "women", position: "object-[24%_30%]" },
  unisex: { name: "unisex", position: "object-[35%_25%]" },
} as const;

type Props = { params: Promise<{ locale: string; category: string }> };

const TITLES = {
  men: "Men Fragrances",
  women: "Women Fragrances",
  unisex: "Unisex Fragrances",
} as const;

const DESCRIPTIONS = {
  men: "KUKO ALMA men extrait de parfum collection.",
  women: "KUKO ALMA women extrait de parfum collection.",
  unisex: "KUKO ALMA unisex extrait de parfum collection.",
} as const;

function findCategory(slug: string) {
  return SHOP_CATEGORIES.find((category) => category.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  const category = findCategory((await params).category);
  if (!category) return {};
  const slug = category.slug as keyof typeof TITLES;
  return {
    title: t(TITLES[slug]),
    description: t(DESCRIPTIONS[slug]),
    alternates: alternates(locale, `/shop/${slug}`),
  };
}

export default async function CategoryPage({ params }: Props) {
  const { locale, t } = await pageLocale(params);
  const category = findCategory((await params).category);
  if (!category) notFound();
  const { products } = await getCatalogue();
  return (
    <ShopView
      title={t(TITLES[category.slug as keyof typeof TITLES])}
      active={category.slug}
      hero={HERO_VIDEOS[category.slug as keyof typeof HERO_VIDEOS]}
      products={localizeProducts(products, locale).filter(
        (product) => product.category.slug === category.slug,
      )}
    />
  );
}
