import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export const metadata: Metadata = {
  title: "About",
  description: "About KUKO ALMA, a luxury extrait de parfum collection from Egypt.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <TextPage title="About">
      <p>
        KUKO ALMA is a collection of luxury extrait de parfum from Egypt, where artistry meets
        intensity in every drop.
      </p>
      <p>
        The collection has fragrances for men, women and unisex wear. Each product page names the
        scent that inspired it. KUKO ALMA is not affiliated with those brands.
      </p>
      <p>
        <Link href="/shop" className="inline-flex min-h-11 items-center underline">
          Shop the collection
        </Link>
      </p>
    </TextPage>
  );
}
