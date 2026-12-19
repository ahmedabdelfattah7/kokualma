import type { Metadata } from "next";
import { alternates } from "@/lib/i18n";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { Link } from "@/components/store/locale";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  return {
    title: t("Returns"),
    description: t("How to ask about a return or a problem with your KUKO ALMA order."),
    alternates: alternates(locale, "/returns"),
  };
}

export default async function ReturnsPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  return (
    <TextPage title={t("Returns")}>
      <p>
        {t(
          "If something is wrong with your order, such as damage in delivery or the wrong item, contact us as soon as you receive it and mention your order number.",
        )}
      </p>
      <p>
        <Link href="/contact" className="underline">
          {t("Contact us")}
        </Link>
      </p>
    </TextPage>
  );
}
