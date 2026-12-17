import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SHOP_CATEGORIES, ShopView } from "@/components/store/shop-view";
import { getCatalogue } from "@/server/storefront";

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

type Props = { params: Promise<{ category: string }> };

function findCategory(slug: string) {
  return SHOP_CATEGORIES.find((category) => category.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = findCategory((await params).category);
  if (!category) return {};
  return {
    title: `${category.label} Fragrances`,
    description: `KUKO ALMA ${category.label.toLowerCase()} extrait de parfum collection.`,
    alternates: { canonical: `/shop/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const category = findCategory((await params).category);
  if (!category) notFound();
  const { products } = await getCatalogue();
  return (
    <ShopView
      title={`${category.label} Fragrances`}
      active={category.slug}
      hero={HERO_VIDEOS[category.slug as keyof typeof HERO_VIDEOS]}
      products={products.filter((product) => product.category.slug === category.slug)}
    />
  );
}
