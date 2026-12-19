import type { Metadata } from "next";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { CartView } from "@/components/store/cart-view";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await pageLocale(params);
  return { title: t("Your cart"), robots: { index: false } };
}

export default async function CartPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <h1 className="text-center text-4xl">{t("Your cart")}</h1>
      <CartView />
    </main>
  );
}
