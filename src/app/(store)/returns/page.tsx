import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export const metadata: Metadata = {
  title: "Returns",
  description: "How to ask about a return or a problem with your KUKO ALMA order.",
  alternates: { canonical: "/returns" },
};

export default function ReturnsPage() {
  return (
    <TextPage title="Returns">
      <p>
        If something is wrong with your order, such as damage in delivery or the wrong item, contact
        us as soon as you receive it and mention your order number.
      </p>
      <p>
        <Link href="/contact" className="underline">
          Contact us
        </Link>
      </p>
    </TextPage>
  );
}
