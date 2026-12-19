import type { Metadata } from "next";
import { alternates } from "@/lib/i18n";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  return {
    title: t("Terms"),
    description: t("Terms for ordering from KUKO ALMA."),
    alternates: alternates(locale, "/terms"),
  };
}

export default async function TermsPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  return (
    <TextPage title={t("Terms")}>
      <h2>{t("Orders")}</h2>
      <p>
        {t(
          "Prices are in Egyptian pounds. An order is confirmed once we accept it. We may cancel an order that we cannot deliver, and will tell you.",
        )}
      </p>
      <h2>{t("Payment")}</h2>
      <p>
        {t(
          "There is no online card payment. You pay cash on delivery, or by Vodafone Cash or InstaPay where offered. Transfer orders are confirmed after the money arrives.",
        )}
      </p>
      <h2>{t("Fragrance names")}</h2>
      <p>
        {t(
          "“Inspired by” describes a scent direction only. Other brand names belong to their owners, and KUKO ALMA is not affiliated with them.",
        )}
      </p>
    </TextPage>
  );
}
