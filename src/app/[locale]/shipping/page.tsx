import type { Metadata } from "next";
import { alternates } from "@/lib/i18n";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  return {
    title: t("Shipping"),
    description: t("Delivery times and fees for KUKO ALMA orders across Egypt."),
    alternates: alternates(locale, "/shipping"),
  };
}

export default async function ShippingPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  return (
    <TextPage title={t("Shipping")}>
      <p>{t("Orders are processed in 2 to 3 business days, Saturday to Thursday.")}</p>
      <h2>{t("Delivery times")}</h2>
      <ul>
        <li>{t("Cairo and Giza: up to 72 hours.")}</li>
        <li>{t("Delta and Alexandria: up to 5 business days.")}</li>
        <li>{t("Upper Egypt and Sinai: up to 7 business days.")}</li>
      </ul>
      <p>{t("The delivery fee for your governorate is shown at checkout before you order.")}</p>
    </TextPage>
  );
}
