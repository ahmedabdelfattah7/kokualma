import type { Metadata } from "next";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for ordering from KUKO ALMA.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <TextPage title="Terms">
      <h2>Orders</h2>
      <p>
        Prices are in Egyptian pounds. An order is confirmed once we accept it. We may cancel an
        order that we cannot deliver, and will tell you.
      </p>
      <h2>Payment</h2>
      <p>
        There is no online card payment. You pay cash on delivery, or by Vodafone Cash or InstaPay
        where offered. Transfer orders are confirmed after the money arrives.
      </p>
      <h2>Fragrance names</h2>
      <p>
        &ldquo;Inspired by&rdquo; describes a scent direction only. Other brand names belong to
        their owners, and KUKO ALMA is not affiliated with them.
      </p>
    </TextPage>
  );
}
