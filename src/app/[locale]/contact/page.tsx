import type { Metadata } from "next";
import { alternates } from "@/lib/i18n";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { TextPage } from "@/components/store/text-page";
import { ContactForm } from "@/components/store/contact-form";

/* Draft wording: TODO(owner) review before launch. */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  return {
    title: t("Contact"),
    description: t("Contact KUKO ALMA about an order or a fragrance."),
    alternates: alternates(locale, "/contact"),
  };
}

export default async function ContactPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  return (
    <TextPage title={t("Contact")}>
      <p>
        {t("You can also reach us on")}{" "}
        <a href="https://www.instagram.com/kuko_alma/" className="underline">
          Instagram
        </a>
        . {t("For an existing order, include your order number.")}
      </p>
      <ContactForm />
    </TextPage>
  );
}
