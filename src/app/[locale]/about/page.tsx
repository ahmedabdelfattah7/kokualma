import type { Metadata } from "next";
import { alternates } from "@/lib/i18n";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { Link } from "@/components/store/locale";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  return {
    title: t("About"),
    description: t("About KUKO ALMA, a luxury extrait de parfum collection from Egypt."),
    alternates: alternates(locale, "/about"),
  };
}

export default async function AboutPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  return (
    <TextPage title={t("About")}>
      <p>
        {t(
          "KUKO ALMA is a collection of luxury extrait de parfum from Egypt, where artistry meets intensity in every drop.",
        )}
      </p>
      <p>
        {t(
          "The collection has fragrances for men, women and unisex wear. Each product page names the scent that inspired it. KUKO ALMA is not affiliated with those brands.",
        )}
      </p>
      <p>
        <Link href="/shop" className="inline-flex min-h-11 items-center underline">
          {t("Shop the collection")}
        </Link>
      </p>
    </TextPage>
  );
}
