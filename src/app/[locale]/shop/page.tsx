import type { Metadata } from "next";
import { ShopView } from "@/components/store/shop-view";
import { alternates } from "@/lib/i18n";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { getCatalogue, localizeProducts } from "@/server/storefront";

export const revalidate = false;

const HERO = { small: "/shop/all-960.webp", large: "/shop/all-1672.webp" };

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  return {
    title: t("Shop All"),
    description: t("Every KUKO ALMA extrait de parfum. Cash on delivery across Egypt."),
    alternates: alternates(locale, "/shop"),
  };
}

export default async function ShopPage({ params }: LocaleParams) {
  const { locale, t } = await pageLocale(params);
  const { products } = await getCatalogue();
  return (
    <ShopView
      title={t("Shop All")}
      active={null}
      products={localizeProducts(products, locale)}
      image={HERO}
    />
  );
}
