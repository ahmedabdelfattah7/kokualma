import type { Metadata } from "next";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { CheckoutLoader } from "@/components/store/checkout-loader";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await pageLocale(params);
  return { title: t("Checkout"), robots: { index: false } };
}

export default async function CheckoutPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  return (
    <main id="main" className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
      <h1 className="text-center text-4xl">{t("Checkout")}</h1>
      <CheckoutLoader />
    </main>
  );
}
