import type { Metadata } from "next";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export const metadata: Metadata = {
  title: "Shipping",
  description: "Delivery times and fees for KUKO ALMA orders across Egypt.",
  alternates: { canonical: "/shipping" },
};

export default function ShippingPage() {
  return (
    <TextPage title="Shipping">
      <p>Orders are processed in 2 to 3 business days, Saturday to Thursday.</p>
      <h2>Delivery times</h2>
      <ul>
        <li>Cairo and Giza: up to 72 hours.</li>
        <li>Delta and Alexandria: up to 5 business days.</li>
        <li>Upper Egypt and Sinai: up to 7 business days.</li>
      </ul>
      <p>The delivery fee for your governorate is shown at checkout before you order.</p>
    </TextPage>
  );
}
