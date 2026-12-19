import type { Metadata } from "next";
import { alternates } from "@/lib/i18n";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { Link } from "@/components/store/locale";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  return {
    title: t("Privacy"),
    description: t("What KUKO ALMA collects when you order and why."),
    alternates: alternates(locale, "/privacy"),
  };
}

export default async function PrivacyPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  return (
    <TextPage title={t("Privacy")}>
      <h2>{t("What we collect")}</h2>
      <ul>
        <li>
          {t(
            "Your name, mobile number, address and, if you give it, your email, to deliver your order.",
          )}
        </li>
        <li>{t("What you ordered, the amount and how you chose to pay.")}</li>
        <li>{t("Your email address if you join our newsletter.")}</li>
        <li>{t("Your message and contact details if you use the contact form.")}</li>
      </ul>
      <p>{t("We never ask for card details. Your cart is kept in your own browser.")}</p>
      <h2>{t("Who processes it")}</h2>
      <p>
        {t(
          "The store runs on Cloudflare, which also checks forms for automated abuse. Order emails are sent through Resend. The courier receives what is needed to deliver your parcel.",
        )}
      </p>
      <p>
        {t("To see or delete your data,")}{" "}
        <Link href="/contact" className="underline">
          {t("contact us")}
        </Link>
        .
      </p>
    </TextPage>
  );
}
