import type { Metadata } from "next";
import { alternates } from "@/lib/i18n";
import { pageLocale, type LocaleParams } from "@/server/locale";
import { JsonLd } from "@/components/store/json-ld";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await pageLocale(params);
  return {
    title: t("Questions and answers"),
    description: t("Payment, delivery and extrait de parfum questions about KUKO ALMA."),
    alternates: alternates(locale, "/faq"),
  };
}

const FAQ = [
  [
    "What is extrait de parfum?",
    "Extrait de parfum is the most concentrated common form of perfume, with more fragrance oil than eau de parfum.",
  ],
  [
    "How can I pay?",
    "Cash on delivery. Vodafone Cash and InstaPay transfers are offered at checkout when available. There is no online card payment.",
  ],
  [
    "Do you deliver across Egypt?",
    "Delivery options and fees for your governorate are shown at checkout.",
  ],
  [
    "How long does delivery take?",
    "Cairo and Giza up to 72 hours, the Delta and Alexandria up to 5 business days, Upper Egypt and Sinai up to 7, after 2 to 3 business days of processing.",
  ],
  [
    "Are your perfumes the original branded perfumes?",
    "No. They are KUKO ALMA fragrances inspired by well-known scents, and are not affiliated with those brands.",
  ],
];

export default async function FaqPage({ params }: LocaleParams) {
  const { t } = await pageLocale(params);
  const questions = FAQ.map(([question, answer]) => [t(question!), t(answer!)] as const);
  return (
    <TextPage title={t("Questions and answers")}>
      {questions.map(([question, answer]) => (
        <section key={question}>
          <h2>{question}</h2>
          <p className="mt-2">{answer}</p>
        </section>
      ))}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: questions.map(([question, answer]) => ({
            "@type": "Question",
            name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        }}
      />
    </TextPage>
  );
}
