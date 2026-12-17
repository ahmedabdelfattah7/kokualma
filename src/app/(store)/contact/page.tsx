import type { Metadata } from "next";
import { TextPage } from "@/components/store/text-page";
import { ContactForm } from "@/components/store/contact-form";

/* Draft wording: TODO(owner) review before launch. */
export const metadata: Metadata = {
  title: "Contact",
  description: "Contact KUKO ALMA about an order or a fragrance.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <TextPage title="Contact">
      <p>
        You can also reach us on{" "}
        <a href="https://www.instagram.com/kuko_alma/" className="underline">
          Instagram
        </a>
        . For an existing order, include your order number.
      </p>
      <ContactForm />
    </TextPage>
  );
}
